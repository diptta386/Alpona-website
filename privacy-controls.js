(function(){
const key="alpona_analytics_consent_v1";
window.alponaAnalyticsAllowed=()=>{try{return localStorage.getItem(key)==="yes";}catch(e){return false;}};
function store(value){try{localStorage.setItem(key,value);if(value==="no")sessionStorage.removeItem("alpona_analytics_session");}catch(e){}document.getElementById("privacyChoice")?.remove();}
window.openPrivacySettings=function(){
document.getElementById("privacyChoice")?.remove();
const box=document.createElement("aside");box.id="privacyChoice";box.setAttribute("aria-label","Privacy preferences");box.style.cssText="position:fixed;left:12px;right:12px;bottom:12px;max-width:460px;z-index:10050;background:#fffdf8;border:1px solid #dfd2c2;border-radius:12px;padding:16px;box-shadow:0 8px 32px #0003;color:#2e241e;font:14px/1.5 Arial,sans-serif";
box.innerHTML='<strong>Your privacy choices</strong><p>Essential storage keeps your cart and secure login working. Optional shop analytics help us improve Alpona. Analytics are off until you allow them. <a href="privacy.html">Privacy policy</a></p><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="primary" data-choice="no">Essential only</button><button type="button" class="secondary" data-choice="yes">Allow analytics</button></div>';
box.querySelectorAll("button").forEach(b=>b.onclick=()=>store(b.dataset.choice));document.body.append(box);
};
document.addEventListener("DOMContentLoaded",()=>{try{if(!localStorage.getItem(key))window.openPrivacySettings();}catch(e){}});
})();