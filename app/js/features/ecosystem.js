/* Tazvera Wallet · Ecosystem information sheet · MIT License */
(function(){
  "use strict";
  Object.assign(L.en,{
    ecoTitle:"Tazvera Ecosystem",ecoIntro:"Three projects. One Tazvera ecosystem.",
    ecoWalletTitle:"Tazvera Wallet",ecoWalletText:"Self-custody wallet for managing digital assets. Your recovery phrase and keys stay under your control.",
    ecoChainTitle:"Tazvera Chain",ecoChainText:"An independent C++ blockchain prototype focused on secure transaction handling and authenticated node communication.",
    ecoChainStatus:"Experimental prototype · Not a public network",
    ecoChainNote:"Consensus and finality are not ready. This is not a public testnet or mainnet. Do not use real funds or production wallet keys.",
    ecoAiTitle:"Tazvera AI",ecoAiText:"A privacy-first multilingual AI companion project with goals for Hindi, Marathi and English, user-controlled memory and permission-based actions.",
    ecoAiStatus:"In development · No released foundation model",
    ecoAiNote:"The current project is an application/API foundation. A fully connected, production-ready AI brain has not yet been verified or released.",
    ecoLearn:"Learn more",ecoWebsite:"Official ecosystem website",ecoGitHub:"GitHub source"
  });
  Object.assign(L.hi,{
    ecoTitle:"Tazvera Ecosystem",ecoIntro:"तीन प्रोजेक्ट्स. एक Tazvera Ecosystem.",
    ecoWalletTitle:"Tazvera Wallet",ecoWalletText:"डिजिटल संपत्ती व्यवस्थापित करण्यासाठी self-custody wallet. तुमची recovery phrase आणि keys तुमच्या नियंत्रणात राहतात.",
    ecoChainTitle:"Tazvera Chain",ecoChainText:"सुरक्षित व्यवहार आणि authenticated node communication वर लक्ष देणारा स्वतंत्र C++ blockchain prototype.",
    ecoChainStatus:"प्रायोगिक प्रोटोटाइप · सार्वजनिक नेटवर्क नाही",
    ecoChainNote:"Consensus आणि finality अजून तयार नाहीत. हे सार्वजनिक testnet किंवा mainnet नाही. खरे पैसे किंवा production wallet keys वापरू नका.",
    ecoAiTitle:"Tazvera AI",ecoAiText:"Hindi, Marathi आणि English संवाद, user-controlled memory आणि permission-based actions या उद्दिष्टांसह privacy-first AI companion प्रोजेक्ट.",
    ecoAiStatus:"विकास सुरू · प्रसिद्ध foundation model नाही",
    ecoAiNote:"सध्याचा प्रोजेक्ट application/API foundation आहे. पूर्ण जोडलेले production-ready AI brain अजून तपासलेले किंवा प्रसिद्ध केलेले नाही.",
    ecoLearn:"अधिक माहिती",ecoWebsite:"अधिकृत Ecosystem वेबसाईट",ecoGitHub:"GitHub कोड"
  });
  document.addEventListener("click",function(e){
    var trigger=e.target.closest("[data-ecosystem]");
    if(!trigger)return;
    e.preventDefault();
    var h='<div class="grab"></div><div class="eco-sheet">'+
      '<div class="eco-head"><div class="eco-kicker">TAZVERA</div><h2>'+esc(t("ecoTitle"))+'</h2><p>'+esc(t("ecoIntro"))+'</p></div>'+
      '<article class="eco-card"><div class="eco-icon">T</div><div class="eco-copy"><h3>'+esc(t("ecoWalletTitle"))+'</h3><span class="eco-status ready">Available</span><p>'+esc(t("ecoWalletText"))+'</p><a href="https://app.tazvera.com" target="_blank" rel="noopener">'+esc(t("ecoLearn"))+' ↗</a></div></article>'+
      '<article class="eco-card"><div class="eco-icon">C</div><div class="eco-copy"><h3>'+esc(t("ecoChainTitle"))+'</h3><span class="eco-status progress">'+esc(t("ecoChainStatus"))+'</span><p>'+esc(t("ecoChainText"))+'</p><p class="eco-note">'+esc(t("ecoChainNote"))+'</p><a href="https://tazvera.com/chain/" target="_blank" rel="noopener">'+esc(t("ecoLearn"))+' ↗</a> · <a href="https://github.com/tazvera/tazvera-chain" target="_blank" rel="noopener">'+esc(t("ecoGitHub"))+' ↗</a></div></article>'+
      '<article class="eco-card"><div class="eco-icon">AI</div><div class="eco-copy"><h3>'+esc(t("ecoAiTitle"))+'</h3><span class="eco-status progress">'+esc(t("ecoAiStatus"))+'</span><p>'+esc(t("ecoAiText"))+'</p><p class="eco-note">'+esc(t("ecoAiNote"))+'</p><a href="https://tazvera.com/ai/" target="_blank" rel="noopener">'+esc(t("ecoLearn"))+' ↗</a> · <a href="https://github.com/tazvera/Tazvera-AI-Companion" target="_blank" rel="noopener">'+esc(t("ecoGitHub"))+' ↗</a></div></article>'+
      '<p class="eco-footer"><a href="https://tazvera.com/" target="_blank" rel="noopener">'+esc(t("ecoWebsite"))+' ↗</a></p></div>';
    sheet(h,false);
  });
})();