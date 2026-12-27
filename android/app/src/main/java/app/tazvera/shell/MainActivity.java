package app.tazvera.shell;

import android.app.Activity;
import android.Manifest;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.Build;
import android.os.Vibrator;
import android.os.VibrationEffect;
import android.provider.Settings;
import android.text.InputType;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.Typeface;
import android.text.TextUtils;
import android.util.Base64;
import android.util.TypedValue;
import android.graphics.drawable.BitmapDrawable;
import android.graphics.drawable.GradientDrawable;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.Menu;
import android.view.ViewGroup;
import android.view.inputmethod.EditorInfo;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.ImageButton;
import android.widget.TextView;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.Toast;

import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebMessageCompat;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/*
 * Tazvera shell: opens a dApp and gives it a wallet (window.ethereum), but only for hosts on the verified list
 * (assets/allowlist.json, generated from the dApp catalogue where domainVerified is true).
 *
 * Two WebViews:
 *  - dappView: the dApp. The provider (assets/provider.js) is injected only into pages whose origin is on the list.
 *  - walletView: the Tazvera wallet web app (app.tazvera.com). Hidden until a request arrives, then shown on top.
 *    Its confirmation sheet and PIN are the same ones the web app uses. This shell does not sign anything itself.
 *
 * Messages use WebView message listeners, so the origin of each message is checked by the system, not by the page.
 */
public class MainActivity extends Activity {

    static final String WALLET_URL = "https://app.tazvera.com/";
    static final String WALLET_HOST = "app.tazvera.com";
    static final long REQUEST_TIMEOUT_MS = 180000L; // 3 minutes to approve or reject

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Set<String> allowedHosts = new HashSet<>();
    private final Set<String> allowedOrigins = new HashSet<>();
    private final Set<String> walletOrigins = new HashSet<>();
    private String firstHost = "";
    private final List<String> dappHosts = new ArrayList<>();
    private LinearLayout column;
    private LinearLayout topBar;
    private LinearLayout topBarRow;
    private boolean barDark = false;
    private final java.util.ArrayList<ImageButton> barIcons = new java.util.ArrayList<>();
    /* The native top bar (name, scan, ☰) shows only after the page says the wallet is unlocked. */
    private boolean barOn = false;
    private TextView walletTitle;
    private View menuDot;
    private boolean dappMode = false; // false: the wallet is the screen; true: a dApp is open
    /* the wallet page says whether one of its sheets is open (AppBridge.sheetState); read at once by Back */
    private volatile boolean sheetOpen = false;

    private WebView dappView;
    private WebView walletView;
    private EditText addressBar;
    private LinearLayout dappBarRow;
    private TextView dappTitle;
    /* Requests that need the user (sign, send, connect, switch): one at a time, in order. */
    private final ArrayDeque<Pending> waiting = new ArrayDeque<>();
    private Pending active;
    /* a wc: pairing link waiting for the wallet page; kept in memory only */
    private String pendingWcUri = null;
    private boolean walletReady = false;
    /* The wallet page's camera request, waiting for the phone's permission answer (scanner). */
    static final int REQ_CAMERA = 7;
    private PermissionRequest pendingCamera;
    static final int MAX_WC_LINK = 2048;
    /* last chain the wallet reported, as hex (for the connect event) */
    private String lastChainHex = "";
    /* Requests that never open the wallet screen (balances, calls, chain id): answered in any order. */
    private final Map<String, Pending> instantInFlight = new HashMap<>();
    static final int MAX_QUEUED = 20;
    static final Set<String> INSTANT = new HashSet<>(Arrays.asList(
            "eth_chainId", "eth_accounts", "eth_getBalance", "eth_call", "eth_blockNumber", "eth_gasPrice", "eth_estimateGas"));

    private static class Pending {
        final String id;
        final String site;
        final String method;
        final String raw;
        final boolean instant;
        final JavaScriptReplyProxy reply;
        Runnable timeout;
        boolean done;

        Pending(String id, String site, String method, String raw, boolean instant, JavaScriptReplyProxy reply) {
            this.id = id;
            this.site = site;
            this.method = method;
            this.raw = raw;
            this.instant = instant;
            this.reply = reply;
        }
    }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        // Fail closed: without these features the provider cannot be injected safely, so no dApp is loaded.
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)
                || !WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            Toast.makeText(this, "Update Android System WebView, then open Tazvera again.", Toast.LENGTH_LONG).show();
            finish();
            return;
        }
        loadAllowlist();
        buildUi();
        setupDapp();
        setupWallet();
        showWallet(); // the app opens on the wallet; a dApp opens only when the user picks one
        handleWcIntent(getIntent());
    }

    private void loadAllowlist() {
        try {
            JSONArray hosts = new JSONObject(readAsset("allowlist.json")).getJSONArray("hosts");
            for (int i = 0; i < hosts.length(); i++) {
                String h = hosts.getString(i).toLowerCase(Locale.ROOT);
                if (firstHost.isEmpty()) firstHost = h;
                allowedHosts.add(h);
                dappHosts.add(h);
                allowedOrigins.add("https://" + h);
            }
        } catch (Exception e) {
            allowedHosts.clear();
            allowedOrigins.clear();
        }
        walletOrigins.add("https://" + WALLET_HOST);
    }

    private void buildUi() {
        column = new LinearLayout(this);
        column.setOrientation(LinearLayout.VERTICAL);
        column.setVisibility(android.view.View.GONE);

        /* The dApp's own top bar: Back, the site name, Close. The typed address box is gone; addresses are
           entered on the wallet's dApps page (its search box). addressBar stays hidden and keeps the host. */
        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setPadding(dp(8), dp(6), dp(8), dp(6));
        bar.setGravity(Gravity.CENTER_VERTICAL);
        dappBarRow = bar;
        TextView backText = new TextView(this);
        backText.setText("\u2190");
        backText.setTextSize(24);
        backText.setTypeface(null, android.graphics.Typeface.BOLD);
        backText.setGravity(Gravity.CENTER);
        backText.setPadding(dp(12), 0, dp(12), 0);
        backText.setContentDescription("Back");
        backText.setOnClickListener(v -> onBackPressed());
        dappTitle = new TextView(this);
        dappTitle.setTextSize(16);
        dappTitle.setTypeface(null, android.graphics.Typeface.BOLD);
        dappTitle.setSingleLine(true);
        dappTitle.setEllipsize(android.text.TextUtils.TruncateAt.END);
        dappTitle.setLayoutParams(new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        TextView closeText = new TextView(this);
        closeText.setText("\u2715");
        closeText.setTextSize(20);
        closeText.setGravity(Gravity.CENTER);
        closeText.setPadding(dp(12), 0, dp(12), 0);
        closeText.setContentDescription("Close");
        closeText.setOnClickListener(v -> showWallet());
        addressBar = new EditText(this);
        addressBar.setSingleLine(true);
        addressBar.setHint(firstHost.isEmpty() ? "Verified dApp address" : "e.g. " + firstHost);
        addressBar.setInputType(InputType.TYPE_TEXT_VARIATION_URI);
        addressBar.setVisibility(android.view.View.GONE);
        bar.addView(backText);
        bar.addView(dappTitle);
        bar.addView(closeText);
        applyDappBarTheme(barDark);
        column.addView(bar, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        dappView = new WebView(this);
        column.addView(dappView, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));

        FrameLayout frame = new FrameLayout(this);
        frame.addView(column, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        walletView = new WebView(this);
        walletView.setBackgroundColor(0xFF0B100D); // dark green until the page paints (was white)
        frame.addView(walletView, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        topBar = buildTopBar();
        topBar.setVisibility(android.view.View.GONE);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.addView(topBar, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        root.addView(frame, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        setContentView(root);

        addressBar.setOnEditorActionListener((v, actionId, event) -> {
            if (actionId == EditorInfo.IME_ACTION_GO) {
                openTyped();
                return true;
            }
            return false;
        });
    }

    /* The native top bar: wallet name, then scan, notifications and menu. Each button presses the web button. */
    private LinearLayout buildTopBar() {
        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setPadding(dp(16), dp(6), dp(6), dp(6));
        topBarRow = bar;
        walletTitle = new TextView(this);
        walletTitle.setText("Wallet");
        walletTitle.setTextSize(TypedValue.COMPLEX_UNIT_SP, 17);
        walletTitle.setTextColor(0xFF0B100D);
        walletTitle.setTypeface(Typeface.DEFAULT_BOLD);
        walletTitle.setSingleLine(true);
        walletTitle.setEllipsize(TextUtils.TruncateAt.END);
        walletTitle.setOnClickListener(v -> pressWeb("[data-wsheet]"));
        bar.addView(walletTitle, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        bar.addView(iconButton(R.drawable.ic_scan, "Scan", "[data-scan]"));
        FrameLayout menuHolder = new FrameLayout(this);
        menuHolder.addView(iconButton(R.drawable.ic_menu, "Menu", "[data-menu]"));
        menuDot = new View(this);
        GradientDrawable dot = new GradientDrawable();
        dot.setShape(GradientDrawable.OVAL);
        dot.setColor(0xFFE5484D);
        menuDot.setBackground(dot);
        menuDot.setVisibility(android.view.View.GONE);
        FrameLayout.LayoutParams dotLp = new FrameLayout.LayoutParams(dp(9), dp(9), Gravity.TOP | Gravity.END);
        dotLp.setMargins(0, dp(8), dp(8), 0);
        menuHolder.addView(menuDot, dotLp);
        bar.addView(menuHolder, new LinearLayout.LayoutParams(dp(44), dp(44)));
        applyBarTheme(barDark);
        return bar;
    }

    /* The bar follows the page theme: light grey in light mode, near-black in dark mode. */
    private void applyBarTheme(boolean dark) {
        barDark = dark;
        if (topBarRow != null) topBarRow.setBackgroundColor(dark ? 0xFF0B0B0D : 0xFFF4F6F5);
        applyDappBarTheme(dark);
        if (walletTitle != null) walletTitle.setTextColor(dark ? 0xFFF5F5F7 : 0xFF111114);
        for (ImageButton b : barIcons) b.setColorFilter(dark ? 0xFFF5F5F7 : 0xFF111114);
    }

    /* The dApp bar follows the same dark or light theme as the native top bar. */
    private void applyDappBarTheme(boolean dark) {
        if (dappBarRow == null) return;
        dappBarRow.setBackgroundColor(dark ? 0xFF0B0B0D : 0xFFF4F6F5);
        int text = dark ? 0xFFF5F5F7 : 0xFF111114;
        dappTitle.setTextColor(text);
        for (int i = 0; i < dappBarRow.getChildCount(); i++) {
            android.view.View c = dappBarRow.getChildAt(i);
            if (c instanceof TextView && c != dappTitle) ((TextView) c).setTextColor(text);
        }
    }

    private ImageButton iconButton(int icon, String description, String selector) {
        ImageButton b = new ImageButton(this);
        barIcons.add(b);
        b.setImageResource(icon);
        b.setBackgroundColor(Color.TRANSPARENT);
        b.setPadding(dp(8), dp(8), dp(8), dp(8));
        b.setContentDescription(description);
        b.setOnClickListener(v -> pressWeb(selector));
        b.setLayoutParams(new LinearLayout.LayoutParams(dp(44), dp(44)));
        return b;
    }

    /* Writes one line into the page's diagnostics log. The text is a fixed string written here, never user input. */
    private void logWeb(String msg) {
        walletView.evaluateJavascript("if(window.tzLog)tzLog('" + msg + "')", null);
    }

    /* The selector is one of the fixed strings above, never user input. */
    private void pressWeb(String selector) {
        /* The ☰ menu button exists only on the home header. On other pages the page has no such button, so the
           page's own menu opener (window.tzOpenMenu) is used instead. */
        String fallback = selector.equals("[data-menu]") ? "else if(window.tzOpenMenu)window.tzOpenMenu();" : "";
        walletView.evaluateJavascript("(function(){var e=document.querySelector('" + selector + "');if(e)e.click();" + fallback + "})()", null);
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    /* The wallet is the first screen, the same web app as in the browser. */
    private void showWallet() {
        dappMode = false;
        column.setVisibility(android.view.View.GONE);
        topBar.setVisibility(barOn ? android.view.View.VISIBLE : android.view.View.GONE);
        walletView.setVisibility(android.view.View.VISIBLE);
    }

    /* A dApp is on screen. The wallet WebView keeps running, hidden, so it can answer requests. */
    private void showDapp(String url) {
        dappMode = true;
        topBar.setVisibility(android.view.View.GONE);
        column.setVisibility(android.view.View.VISIBLE);
        if (active == null) walletView.setVisibility(android.view.View.INVISIBLE);
        Uri u = Uri.parse(url);
        addressBar.setText(lower(u.getHost()));
        if (dappTitle != null) dappTitle.setText(lower(u.getHost()));
        if (!url.equals(dappView.getUrl())) dappView.loadUrl(url);
    }

    /* No overflow menu: the web ☰ menu has the dApps row, and Back returns from a dApp to the wallet. */
    @Override
    public boolean onCreateOptionsMenu(Menu menu) {
        return false;
    }

    /* Only the wallet page (the wallet host) can reach this; it opens the same native dialog as before. */
    private final class AppBridge {
        /* called by the wallet page whenever a sheet opens or closes */
        @android.webkit.JavascriptInterface
        public void sheetState(boolean open) {
            sheetOpen = open;
        }

        /* A short vibration, 10 to 60 ms. Does nothing when the phone's touch vibration is off. */
        @android.webkit.JavascriptInterface
        public void buzz(int ms) {
            try {
                if (Settings.System.getInt(getContentResolver(), Settings.System.HAPTIC_FEEDBACK_ENABLED, 1) == 0) return;
                Vibrator v = (Vibrator) getSystemService(VIBRATOR_SERVICE);
                if (v == null || !v.hasVibrator()) return;
                long d = Math.max(10, Math.min(60, ms));
                v.vibrate(VibrationEffect.createOneShot(d, VibrationEffect.DEFAULT_AMPLITUDE));
            } catch (Exception e) {
                /* no vibration is fine */
            }
        }

        /* Closes the app at once, when the user confirms "Exit" on the wallet's exit sheet. */
        @android.webkit.JavascriptInterface
        public void exitApp() {
            runOnUiThread(MainActivity.this::finish);
        }

        /* A light touch tap for buttons. It uses Android's own touch feedback, the same one other apps use, so it follows
           the phone's "touch vibration" setting. If the phone does not give it, nothing happens (no extra vibration). */
        @android.webkit.JavascriptInterface
        public void tap() {
            runOnUiThread(() -> {
                try {
                    boolean ok = walletView != null && walletView.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP);
                    if (!ok) logVibrateOnce("touch feedback not given by this phone");
                } catch (Exception e) {
                    logVibrateOnce("touch feedback failed: " + e.getClass().getSimpleName());
                }
            });
        }

        /* A warning buzz (wrong PIN). It ignores the phone's touch-vibration setting, because it is a warning, not decoration.
           If the phone cannot vibrate at all, it writes one log line per app run and does nothing else. */
        @android.webkit.JavascriptInterface
        public void alert(int ms) {
            try {
                Vibrator v = (Vibrator) getSystemService(VIBRATOR_SERVICE);
                if (v == null || !v.hasVibrator()) {
                    logVibrateOnce("this phone has no vibrator");
                    return;
                }
                long d = Math.max(10, Math.min(60, ms));
                v.vibrate(VibrationEffect.createOneShot(d, VibrationEffect.DEFAULT_AMPLITUDE));
            } catch (Exception e) {
                logVibrateOnce("vibrate failed: " + e.getClass().getSimpleName());
            }
        }

        @android.webkit.JavascriptInterface
        public void chooseDapp() {
            runOnUiThread(MainActivity.this::chooseDapp);
        }

        /* The wallet picture (a small PNG from the page) shown before the wallet name. Empty = no picture. */
        @android.webkit.JavascriptInterface
        public void setAvatar(String b64) {
            Bitmap bm = null;
            try {
                if (b64 != null && !b64.isEmpty()) {
                    byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
                    bm = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
                }
            } catch (Exception e) {
                bm = null;
            }
            final Bitmap picture = bm;
            runOnUiThread(() -> {
                if (picture == null) {
                    logWeb("avatar: none");
                    walletTitle.setCompoundDrawables(null, null, null, null);
                    return;
                }
                logWeb("avatar: shown");
                BitmapDrawable d = new BitmapDrawable(getResources(), picture);
                int side = dp(26);
                d.setBounds(0, 0, side, side);
                walletTitle.setCompoundDrawables(d, null, null, null);
                walletTitle.setCompoundDrawablePadding(dp(8));
            });
        }

        /* The page reports whether news is waiting; the red dot on ☰ shows it. */
        @android.webkit.JavascriptInterface
        public void setBadge(boolean on) {
            runOnUiThread(() -> menuDot.setVisibility(on ? android.view.View.VISIBLE : android.view.View.GONE));
        }

        /* The page says whether the wallet is open (unlocked). Before the PIN, the native bar stays hidden. */
        /* The page tells the shell whether it is in dark mode, so the bar matches. */
        @android.webkit.JavascriptInterface
        public void setDark(boolean on) {
            runOnUiThread(() -> applyBarTheme(on));
        }

        @android.webkit.JavascriptInterface
        public void setBarShown(boolean on) {
            runOnUiThread(() -> {
                barOn = on;
                if (!dappMode) topBar.setVisibility(on ? android.view.View.VISIBLE : android.view.View.GONE);
            });
        }

        /* The page reports the wallet name; it is shown only, never used for anything else. */
        @android.webkit.JavascriptInterface
        public void setTitle(String name) {
            final String shown = name == null ? "" : name;
            runOnUiThread(() -> walletTitle.setText(shown));
        }
    }

    /* Lists only the verified dApps (the allowlist). */
    private void chooseDapp() {
        final String[] hosts = dappHosts.toArray(new String[0]);
        if (hosts.length == 0) {
            Toast.makeText(this, "No verified dApps are available.", Toast.LENGTH_LONG).show();
            return;
        }
        new AlertDialog.Builder(this)
                .setTitle("Verified dApps")
                .setItems(hosts, (dialog, which) -> showDapp("https://" + hosts[which] + "/"))
                .show();
    }

    private void openTyped() {
        String typed = addressBar.getText().toString().trim();
        if (typed.isEmpty()) return;
        if (!typed.startsWith("http")) typed = "https://" + typed;
        Uri uri = Uri.parse(typed);
        if ("https".equals(uri.getScheme()) && allowedHosts.contains(lower(uri.getHost()))) {
            showDapp(typed);
        } else {
            Toast.makeText(this, "This site is not on the verified list. The wallet will not connect to it here.", Toast.LENGTH_LONG).show();
        }
    }

    private void setupDapp() {
        WebSettings s = dappView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        dappView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if ("https".equals(uri.getScheme()) && allowedHosts.contains(lower(uri.getHost()))) {
                    return false; // stays in the shell, where the provider is
                }
                // (see onPageFinished for the check that the provider really arrived)
                // any other page opens outside the shell, where no wallet is offered
                if ("https".equals(uri.getScheme())) {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                }
                return true;
            }

            /* Check that the provider arrived on a verified page. If it did not, say so on screen,
               so the cause can be seen on the phone instead of guessed. */
            @Override
            public void onPageFinished(WebView view, String url) {
                Uri uri = Uri.parse(url == null ? "" : url);
                if (!"https".equals(uri.getScheme()) || !allowedHosts.contains(lower(uri.getHost()))) return;
                view.evaluateJavascript("(window.ethereum && window.ethereum.isTazvera) ? 'yes' : 'no'", (ValueCallback<String>) result -> {
                    if (!"\"yes\"".equals(result)) {
                        Toast.makeText(MainActivity.this, "Wallet not injected on " + lower(uri.getHost()) + ". Tell the developer.", Toast.LENGTH_LONG).show();
                    }
                });
            }
        });
        if (allowedOrigins.isEmpty()) return; // no verified list: no provider, no dApp
        // The provider is injected into pages on the list only (origin rules).
        WebViewCompat.addDocumentStartJavaScript(dappView, readAsset("provider.js"), allowedOrigins);
        WebViewCompat.addWebMessageListener(dappView, "tazAndroid", allowedOrigins,
                (view, message, sourceOrigin, isMainFrame, reply) -> onDappMessage(message, sourceOrigin, reply));
    }

    private void setupWallet() {
        WebSettings s = walletView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        walletView.addJavascriptInterface(new AppBridge(), "TazveraApp");
        walletView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                return !("https".equals(uri.getScheme()) && WALLET_HOST.equals(lower(uri.getHost())));
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                Uri u = Uri.parse(url == null ? "" : url);
                if ("https".equals(u.getScheme()) && WALLET_HOST.equals(lower(u.getHost()))) {
                    walletReady = true;
                    logWeb("page: loaded");
                    deliverWc();
                }
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, android.webkit.WebResourceError error) {
                if (request.isForMainFrame()) {
                    logWeb("page: load error " + error.getErrorCode());
                }
            }
        });
        WebViewCompat.addWebMessageListener(walletView, "tazWalletNative", walletOrigins,
                (view, message, sourceOrigin, isMainFrame, reply) -> onWalletMessage(message, sourceOrigin));
        /* The scanner in the wallet page asks for the camera. Only the wallet's own https page may use it,
           and only for video. The dApp view has no such handler, so it gets no camera. */
        walletView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(PermissionRequest request) {
                String[] res = request.getResources();
                Uri u = request.getOrigin();
                boolean ours = u != null && "https".equals(u.getScheme()) && WALLET_HOST.equals(lower(u.getHost()));
                if (!ours || res.length != 1 || !PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res[0])) {
                    request.deny();
                    return;
                }
                if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                    request.grant(res);
                    return;
                }
                if (pendingCamera != null) pendingCamera.deny();
                pendingCamera = request;
                requestPermissions(new String[] { Manifest.permission.CAMERA }, REQ_CAMERA);
            }
        });
        walletView.loadUrl(WALLET_URL);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode != REQ_CAMERA || pendingCamera == null) return;
        PermissionRequest r = pendingCamera;
        pendingCamera = null;
        if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) r.grant(r.getResources());
        else r.deny();
    }

    /* A request from a dApp page (never from the wallet). Instant ones go straight to the wallet; the rest queue. */
    private void onDappMessage(WebMessageCompat message, Uri sourceOrigin, JavaScriptReplyProxy reply) {
        String raw = message.getData();
        String id;
        String method;
        try {
            JSONObject o = new JSONObject(raw);
            id = o.getString("id");
            method = o.optString("method", "");
        } catch (Exception e) {
            return; // no id, nothing to answer
        }
        String scheme = sourceOrigin == null ? "" : sourceOrigin.getScheme();
        String host = sourceOrigin == null ? "" : lower(sourceOrigin.getHost());
        if (!"https".equals(scheme) || !allowedHosts.contains(host)) {
            answerDapp(reply, id, errorJson(4100, "This site is not on the verified list"));
            return;
        }
        if (waiting.size() + instantInFlight.size() + (active == null ? 0 : 1) >= MAX_QUEUED) {
            answerDapp(reply, id, errorJson(-32002, "Too many requests at once. Try again in a moment."));
            return;
        }
        boolean instant = INSTANT.contains(method);
        Pending p = new Pending(id, host, method, raw, instant, reply);
        if (instant) {
            instantInFlight.put(id, p);
            startTimeout(p);
            sendToWallet(p);
        } else {
            waiting.add(p);
            pumpQueue();
        }
    }

    private void startTimeout(Pending p) {
        p.timeout = () -> finishPending(p, errorJson(4001, "Timed out"));
        handler.postDelayed(p.timeout, REQUEST_TIMEOUT_MS);
    }

    /* Starts the next request that needs the user, if none is on screen. */
    private void pumpQueue() {
        if (active != null) return;
        Pending next = waiting.poll();
        if (next == null) return;
        active = next;
        walletView.setVisibility(android.view.View.VISIBLE);
        startTimeout(next);
        sendToWallet(next);
    }

    private void sendToWallet(Pending p) {
        String call = "(window.tazBridgeFromNative ? (window.tazBridgeFromNative("
                + JSONObject.quote(p.site) + "," + JSONObject.quote(p.id) + "," + JSONObject.quote(p.raw) + "), true) : false)";
        walletView.evaluateJavascript(call, (ValueCallback<String>) result -> {
            if (!"true".equals(result)) {
                finishPending(p, errorJson(4900, "The wallet is not ready. Check the internet and try again."));
            }
        });
    }

    /* The wallet's answer, from the Tazvera web app only. */
    private void onWalletMessage(WebMessageCompat message, Uri sourceOrigin) {
        if (sourceOrigin == null || !"https".equals(sourceOrigin.getScheme()) || !WALLET_HOST.equals(lower(sourceOrigin.getHost()))) {
            return;
        }
        try {
            JSONObject o = new JSONObject(message.getData());
            if (o.has("open")) {
                openFromWallet(o.getString("open"));
                return;
            }
            String id = o.getString("id");
            String out = o.getJSONObject("out").toString();
            Pending p = instantInFlight.get(id);
            if (p == null && active != null && active.id.equals(id)) p = active;
            if (p != null) finishPending(p, out);
        } catch (Exception e) {
            // malformed message from the wallet: ignored
        }
    }

    @Override
    protected void onNewIntent(android.content.Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleWcIntent(intent);
    }

    /* A wc: link from any app. Only the wc: scheme and a length limit are checked here; the wallet checks the
       rest (the pairing sheet shows the dApp and needs Connect). The link goes into the wallet page, never a dApp. */
    private void handleWcIntent(android.content.Intent intent) {
        if (intent == null || intent.getData() == null) return;
        Uri data = intent.getData();
        if (!"wc".equalsIgnoreCase(data.getScheme())) return;
        String uri = data.toString();
        if (uri.length() > MAX_WC_LINK) {
            Toast.makeText(this, "This connection link is too long. Ask the site for a new one.", Toast.LENGTH_LONG).show();
            return;
        }
        pendingWcUri = uri;
        showWallet();
        deliverWc();
    }

    /* hands the link to the wallet page; kept until the page confirms it took it */
    private void deliverWc() {
        if (pendingWcUri == null || !walletReady) return;
        final String uri = pendingWcUri;
        String call = "(window.tazWcLink ? (window.tazWcLink(" + JSONObject.quote(uri) + "), true) : false)";
        walletView.evaluateJavascript(call, (ValueCallback<String>) result -> {
            if ("true".equals(result) && uri.equals(pendingWcUri)) pendingWcUri = null;
        });
    }

    /* The wallet asked to open a site (a dApp button or the address bar). Verified hosts open in the shell,
       where the provider is; any other https site opens in the phone's browser, as before. */
    private void openFromWallet(String url) {
        Uri uri = Uri.parse(url == null ? "" : url);
        if (!"https".equals(uri.getScheme()) || uri.getHost() == null) return;
        if (allowedHosts.contains(lower(uri.getHost()))) {
            showDapp(url);
        } else {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        }
    }

    private void finishPending(Pending p, String resultJson) {
        if (p.done) return;
        p.done = true;
        handler.removeCallbacks(p.timeout);
        notifyDapp(p, resultJson);
        answerDapp(p.reply, p.id, resultJson);
        if (p.instant) {
            instantInFlight.remove(p.id);
            return;
        }
        if (active == p) active = null;
        if (active == null && waiting.isEmpty()) {
            walletView.setVisibility(dappMode ? android.view.View.INVISIBLE : android.view.View.VISIBLE);
        }
        pumpQueue();
    }

    /* Pushes the events a successful answer implies, to the dApp page that asked. */
    private void notifyDapp(Pending p, String resultJson) {
        try {
            JSONObject o = new JSONObject(resultJson);
            if (o.has("error")) return;
            Object result = o.opt("result");
            if ("eth_chainId".equals(p.method) && result instanceof String) {
                lastChainHex = (String) result;
                return;
            }
            if (("eth_accounts".equals(p.method) || "eth_requestAccounts".equals(p.method)) && result instanceof JSONArray) {
                JSONArray accounts = (JSONArray) result;
                if (accounts.length() == 0) return;
                pushEvent(p.reply, "accountsChanged", accounts);
                if (!lastChainHex.isEmpty()) {
                    JSONObject data = new JSONObject();
                    data.put("chainId", lastChainHex);
                    pushEvent(p.reply, "connect", data);
                }
                return;
            }
            if ("wallet_switchEthereumChain".equals(p.method) && result == JSONObject.NULL) {
                JSONArray params = new JSONObject(p.raw).optJSONArray("params");
                JSONObject first = params == null ? null : params.optJSONObject(0);
                String chainId = first == null ? "" : first.optString("chainId", "");
                if (!chainId.isEmpty()) {
                    lastChainHex = chainId;
                    pushEvent(p.reply, "chainChanged", chainId);
                }
            }
        } catch (Exception e) {
            // a malformed answer pushes nothing
        }
    }

    private void pushEvent(JavaScriptReplyProxy reply, String name, Object data) {
        try {
            JSONObject event = new JSONObject();
            event.put("name", name);
            event.put("data", data);
            JSONObject msg = new JSONObject();
            msg.put("event", event);
            reply.postMessage(msg.toString());
        } catch (Exception e) {
            // the page has gone away; nothing to push to
        }
    }

    private void answerDapp(JavaScriptReplyProxy reply, String id, String resultJson) {
        try {
            reply.postMessage("{\"id\":" + JSONObject.quote(id) + ",\"reply\":" + resultJson + "}");
        } catch (Exception e) {
            // the page has gone away; nothing to answer
        }
    }

    @Override
    public void onBackPressed() {
        if (active != null) {
            finishPending(active, errorJson(4001, "Cancelled"));
            return;
        }
        if (dappMode) {
            if (dappView.canGoBack()) {
                dappView.goBack();
                return;
            }
            if (closeSheetFirst()) return;
            showWallet();
            return;
        }
        if (closeSheetFirst()) return;
        if (walletView.canGoBack()) {
            walletView.goBack();
            return;
        }
        super.onBackPressed();
    }

    /* The wallet page shows its sheets (menus, Network, Settings, Send, approvals) on the same page, so Back
       closes the sheet first. The answer comes from the flag the page keeps up to date, so it is immediate;
       the page is then asked to close the sheet. If the page finds no sheet, the flag is cleared. */
    private boolean closeSheetFirst() {
        if (!sheetOpen) return false;
        walletView.evaluateJavascript("(window.tzBack&&window.tzBack())?1:0", value -> {
            if ("\"0\"".equals(value)) sheetOpen = false;
        });
        return true;
    }

    private static boolean vibrateLogged;

    /* Writes why the warning buzz did not happen. Only the first failure is logged, so the log is not flooded. */
    private static void logVibrateOnce(String why) {
        if (vibrateLogged) return;
        vibrateLogged = true;
        android.util.Log.w("TazveraVibrate", "Warning vibration skipped: " + why);
    }

    private static String errorJson(int code, String message) {
        return "{\"error\":{\"code\":" + code + ",\"message\":" + JSONObject.quote(message) + "}}";
    }

    private static String lower(String s) {
        return s == null ? "" : s.toLowerCase(Locale.ROOT);
    }

    private String readAsset(String name) {
        try (InputStream in = getAssets().open(name)) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[4096];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            return new String(out.toByteArray(), StandardCharsets.UTF_8);
        } catch (Exception e) {
            return "";
        }
    }
}
