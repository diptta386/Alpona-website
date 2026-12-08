(function(){
const fields="id,name,category,description,price,stock,image_url,active,weight_kg,customizable,gallery_images,design_group,design_group_name,design_label";
let inflight=null,lastRows=null;
function convert(p){return {id:Number(p.id),name:String(p.name||""),category:String(p.category||""),description:String(p.description||""),price:Number(p.price||0),stock:Number(p.stock||0),weight_kg:Number(p.weight_kg||0.5),image:p.image_url||"assets/logo.jpeg",active:p.active!==false,customizable:p.customizable===true,gallery_images:Array.isArray(p.gallery_images)?p.gallery_images:[],design_group:p.design_group||null,design_group_name:p.design_group_name||null,design_label:p.design_label||null};}
function notice(message,retry){const grid=document.getElementById("products");if(!grid)return;let node=document.getElementById("alponaCatalogNotice");if(!node){node=document.createElement("div");node.id="alponaCatalogNotice";node.setAttribute("role","status");node.style.cssText="padding:14px;color:#6f1f19;text-align:center";grid.before(node);}node.replaceChildren(document.createTextNode(message));if(retry){const b=document.createElement("button");b.type="button";b.className="secondary";b.textContent="Reload products";b.style.marginLeft="8px";b.onclick=()=>window.alponaLoadPublicCatalog(true).catch(()=>{});node.append(b);}}
window.alponaLoadPublicCatalog=function(force=false){
if(inflight)return inflight;if(!force&&lastRows!==null)return Promise.resolve(lastRows);
inflight=(async()=>{if(!lastRows?.length)notice("Loading products…",false);try{
const url=SUPABASE_URL+"/rest/v1/products?select="+encodeURIComponent(fields)+"&active=eq.true&order=id.asc";
const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),15000);let response;
try{response=await fetch(url,{method:"GET",headers:{apikey:SUPABASE_KEY},credentials:"omit",signal:ctrl.signal});}finally{clearTimeout(timer);}
if(!response.ok)throw new Error("Catalog HTTP "+response.status);
const rows=await response.json();if(!Array.isArray(rows))throw new Error("Invalid catalog data");const safe=rows.filter(p=>p.active!==false).map(convert);
window.alponaSetPublicProducts(safe);lastRows=rows;document.getElementById("alponaCatalogNotice")?.remove();if(!safe.length)notice("No products are currently available.",false);return rows;
}catch(e){notice("Products could not load. Please reload.",true);throw e;}finally{inflight=null;}})();return inflight;};
window.alponaLoadPublicCatalog().catch(()=>{});
})();