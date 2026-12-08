const DEFAULT_PRODUCTS=[
{id:1,name:"Hand-painted Alpona Décor Set",category:"Home Décor",price:1250,cost:650,stock:8,image:"assets/decor.jpeg",description:"Traditional hand-painted decorative set inspired by Bengali alpona motifs. Perfect for festive décor, gifting and home styling."},
{id:2,name:"Hand-painted Peacock Tote",category:"Bags",price:850,cost:390,stock:12,image:"assets/bag.jpeg",description:"Reusable fabric tote featuring a hand-painted peacock motif and traditional decorative detailing."},
{id:3,name:"Traditional Hand-painted Wear",category:"Clothing",price:1650,cost:780,stock:6,image:"assets/clothing.jpeg",description:"Wearable art inspired by Bengali motifs, combining traditional style with detailed hand-painted craftsmanship."}
];

function get(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function set(key,val){localStorage.setItem(key,JSON.stringify(val))}
if (!localStorage.getItem("alpona_products_cache_fixed")) {
  localStorage.removeItem("alpona_products");
  localStorage.removeItem("alpona_cart");
  localStorage.setItem("alpona_products_cache_fixed", "yes");
}
if(!localStorage.getItem("alpona_orders"))set("alpona_orders",[]);
if(!localStorage.getItem("alpona_expenses"))set("alpona_expenses",[]);
let cart=get("alpona_cart",[]);

const money=n=>"৳"+Number(n||0).toLocaleString();
function toast(t){const x=document.getElementById("toast");x.textContent=t;x.classList.add("show");setTimeout(()=>x.classList.remove("show"),1800)}
function closeModal(id){if(id==="productModal"){closeProductDialog();return;}document.getElementById(id).classList.remove("show")}

function products(){return get("alpona_products",[])}
function productEscape(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function productDisplayName(p){const label=String(p.design_label||"").trim();if(label)return label;const name=String(p.name||"").trim(),group=String(p.design_group_name||"").trim();return group&&name.startsWith(group+" — ")?name.slice(group.length+3).trim():name;}
function productPhotos(p){return [...new Set([p.image,...(Array.isArray(p.gallery_images)?p.gallery_images:[])].filter(Boolean))];}
function designChoices(p){return p.design_group ? products().filter(x=>x.active!==false&&x.design_group===p.design_group).sort((a,b)=>Number(a.id)-Number(b.id)) : [p];}
function photoDeck(p,card=false){
 const choices=designChoices(p);
 return choices.length>1?choices.flatMap(x=>(card?productPhotos(x).slice(0,1):productPhotos(x)).map(url=>({url,id:Number(x.id)}))):productPhotos(p).map(url=>({url,id:Number(p.id)}));
}
function galleryMarkup(p,card=false,photoIndex=null){
 const deck=photoDeck(p,card);const index=photoIndex!==null&&deck[photoIndex]?.id===Number(p.id)?photoIndex:Math.max(0,deck.findIndex(x=>x.id===Number(p.id)));const first=deck[index]||{url:"assets/logo.jpeg",id:Number(p.id)};
 const alt=productEscape(productDisplayName(p));
 return '<div class="alGallery '+(card?'alGalleryCard':'alGalleryDetail')+'" data-product="'+Number(p.id)+'" data-card="'+(card?'1':'0')+'" data-index="'+index+'" data-selected="'+first.id+'">'+
 '<button type="button" class="alPhotoMain" '+(card?'onclick="openProduct(Number(this.parentElement.dataset.selected))"':'aria-label="View full product image" onclick="openGalleryImage(this)"')+'><img src="'+productEscape(first.url)+'" alt="'+alt+'" loading="lazy" decoding="async"></button>'+
 (deck.length>1?'<button type="button" class="alPhotoArrow alPrev" aria-label="Previous photo" onclick="moveGallery(this.parentElement,-1)">‹</button><button type="button" class="alPhotoArrow alNext" aria-label="Next photo" onclick="moveGallery(this.parentElement,1)">›</button><span class="alPhotoCount" aria-live="polite">'+(index+1)+' / '+deck.length+'</span>':'')+
 (!card&&deck.length>1?'<div class="alThumbs">'+deck.map((x,i)=>'<button type="button" aria-label="Photo '+(i+1)+'" aria-pressed="'+(i===index)+'" onclick="setGallery(this.closest(\'.alGallery\'),'+i+')"><img src="'+productEscape(x.url)+'" alt="" loading="lazy"></button>').join("")+'</div>':'')+'</div>';
}
function setGallery(root,index){
 const p=products().find(x=>Number(x.id)===Number(root.dataset.product));if(!p)return;
 const deck=photoDeck(p,root.dataset.card==="1");if(!deck.length)return;
 index=(index+deck.length)%deck.length;const selected=products().find(x=>Number(x.id)===deck[index].id);if(!selected)return;
 if(root.dataset.card!=="1"&&Number(root.dataset.product)!==Number(selected.id)){openProduct(selected.id,index);return;}
 root.dataset.index=String(index);root.dataset.selected=String(deck[index].id);
 if(root.dataset.card==="1"&&designChoices(p).length>1){
  const card=root.closest(".card");const price=card.querySelector(".priceRow .price"),stock=card.querySelector(".priceRow .stock"),label=card.querySelector(".alSelectedDesign"),name=card.querySelector(".alProductName");
  if(price)price.textContent=money(selected.price);if(stock)stock.textContent=selected.stock>0?selected.stock+" available":"Out of stock";
  if(label)label.textContent=productDisplayName(selected);
  if(name)name.textContent=productDisplayName(selected);
 }
 const img=root.querySelector(".alPhotoMain img");img.src=deck[index].url;img.alt=productDisplayName(selected);
 const count=root.querySelector(".alPhotoCount");if(count)count.textContent=(index+1)+" / "+deck.length;
 root.querySelectorAll(".alThumbs button").forEach((b,i)=>b.setAttribute("aria-pressed",String(i===index)));
}
function moveGallery(root,delta){setGallery(root,Number(root.dataset.index)+delta);}
// Upgrade old cached HTML if it loads the new script before the new index arrives.
const legacyProductModal=document.getElementById("productModal");
if(legacyProductModal&&!document.getElementById("productDialogClose")){
 legacyProductModal.outerHTML="<div id=\"productModal\" class=\"modal\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"productDialogTitle\">\n  <div class=\"modalCard productModalCard\">\n    <header class=\"alProductDialogBar\">\n      <button type=\"button\" class=\"alProductBack\" onclick=\"closeProductDialog()\" aria-label=\"Back to shop\">‹ Back</button>\n      <strong id=\"productDialogTitle\">Product details</strong>\n      <button type=\"button\" id=\"productDialogClose\" class=\"alProductClose\" onclick=\"closeProductDialog()\" aria-label=\"Close product details\">×</button>\n    </header>\n    <div id=\"productDialogScroll\" class=\"alProductDialogScroll\"><div id=\"productDetails\"></div></div>\n    <div id=\"productImageViewer\" class=\"alProductViewer\" role=\"dialog\" aria-modal=\"true\" aria-label=\"Full product photo\" hidden>\n      <header class=\"alProductViewerBar\"><button type=\"button\" onclick=\"closeProductViewer()\">‹ Back to product</button><button type=\"button\" id=\"productViewerClose\" onclick=\"closeProductViewer()\" aria-label=\"Close full photo\">×</button></header>\n      <img id=\"productViewerImg\" alt=\"\">\n    </div>\n  </div>\n</div>";
}
let productDialogOpen=false,productViewerOpen=false,productHistoryKey=null,productHistoryOwned=false,productHistoryPending=false,productReturnFocus=null,productViewerFocus=null,productScrollY=0;
function productDialogState(){return history.state?.alponaProductDialog;}
function productPushHistory(level){
 try{history.pushState({...history.state,alponaProductDialog:{key:productHistoryKey,level}},"",location.href);return true;}catch(e){return false;}
}
function showProductDialog(){
 const modal=document.getElementById("productModal");
 if(productDialogOpen)return;
 productDialogOpen=true;productReturnFocus=document.activeElement;productScrollY=window.scrollY||0;
 productHistoryKey=String(Date.now())+"-"+Math.random().toString(36).slice(2);
 productHistoryOwned=!productHistoryPending&&productPushHistory("product");
 modal.classList.add("show");document.body.classList.add("alProductDialogOpen");document.body.style.setProperty("--al-product-scroll",(-productScrollY)+"px");
 const scroll=document.getElementById("productDialogScroll");if(scroll)scroll.scrollTop=0;
 document.getElementById("productDialogClose")?.focus({preventScroll:true});
}
function hideProductViewer(){
 const viewer=document.getElementById("productImageViewer");if(!viewer)return;
 viewer.hidden=true;productViewerOpen=false;document.getElementById("productViewerImg").removeAttribute("src");
 const focus=productViewerFocus;productViewerFocus=null;if(focus?.isConnected)focus.focus({preventScroll:true});
}
function hideProductDialog(){
 if(!productDialogOpen)return;
 hideProductViewer();productDialogOpen=false;
 document.getElementById("productModal").classList.remove("show");
 document.body.classList.remove("alProductDialogOpen");document.body.style.removeProperty("--al-product-scroll");
 window.scrollTo(0,productScrollY);
 const focus=productReturnFocus;productReturnFocus=null;if(focus?.isConnected)focus.focus({preventScroll:true});
}
function closeProductDialog(){
 if(!productDialogOpen)return;
 const state=productDialogState(),owned=productHistoryOwned&&state?.key===productHistoryKey;
 hideProductDialog();
 if(owned){productHistoryPending=true;history.go(state.level==="image"?-2:-1);}
 productHistoryOwned=false;
}
function openGalleryImage(button){
 const img=button.querySelector("img"),url=img?.src;
 if(!productDialogOpen||productViewerOpen||!url||!/^https?:\/\//i.test(url))return;
 productViewerFocus=button;
 const viewer=document.getElementById("productImageViewer"),target=document.getElementById("productViewerImg");
 target.src=url;target.alt=img.alt||"Product image";viewer.hidden=false;productViewerOpen=true;
 if(productHistoryOwned)productPushHistory("image");
 document.getElementById("productViewerClose")?.focus({preventScroll:true});
}
function closeProductViewer(){
 if(!productViewerOpen)return;
 const state=productDialogState();hideProductViewer();
 if(productHistoryOwned&&state?.key===productHistoryKey&&state.level==="image"){productHistoryPending=true;history.back();}
}
window.addEventListener("popstate",()=>{
 productHistoryPending=false;
 if(!productDialogOpen)return;
 const state=productDialogState();
 if(state?.key!==productHistoryKey){hideProductDialog();productHistoryOwned=false;}
 else if(state.level==="product"&&productViewerOpen)hideProductViewer();
});
document.addEventListener("keydown",e=>{
 if(!productDialogOpen)return;
 if(e.key==="Escape"){e.preventDefault();if(productViewerOpen)closeProductViewer();else closeProductDialog();}
 if(e.key==="Tab"){
  const scope=document.getElementById(productViewerOpen?"productImageViewer":"productModal");
  const focusable=[...scope.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]')].filter(el=>el.getClientRects().length&&!el.closest("[hidden]"));
  if(!focusable.length)return;
  const first=focusable[0],last=focusable[focusable.length-1];
  if(e.shiftKey&&(document.activeElement===first||!scope.contains(document.activeElement))){e.preventDefault();last.focus();}
  else if(!e.shiftKey&&(document.activeElement===last||!scope.contains(document.activeElement))){e.preventDefault();first.focus();}
 }
});
document.getElementById("productModal")?.addEventListener("click",e=>{if(e.target.id==="productModal")closeProductDialog();});
document.getElementById("productImageViewer")?.addEventListener("click",e=>{if(e.target.id==="productImageViewer")closeProductViewer();});
let galleryTouch=null,lastGallerySwipe=0;
document.addEventListener("touchstart",e=>{const root=e.target.closest(".alPhotoMain")?.parentElement;if(root&&e.touches.length===1)galleryTouch={root,x:e.touches[0].clientX,y:e.touches[0].clientY};else galleryTouch=null;},{passive:true});
document.addEventListener("touchend",e=>{if(!galleryTouch)return;const {root,x,y}=galleryTouch;galleryTouch=null;const t=e.changedTouches[0];if(!t)return;const dx=t.clientX-x,dy=t.clientY-y;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5){lastGallerySwipe=Date.now();moveGallery(root,dx<0?1:-1);root.dataset.swiped=String(lastGallerySwipe);}},{passive:true});
document.addEventListener("click",e=>{const root=e.target.closest(".alPhotoMain")?.parentElement;if(root&&Date.now()-Math.max(lastGallerySwipe,Number(root.dataset.swiped||0))<350){e.preventDefault();e.stopImmediatePropagation();}},true);
function renderProducts(){
 const ps=products().filter(p=>p.active!==false),cat=document.getElementById("categoryFilter"),current=cat.value;
 const cats=[...new Set(ps.map(p=>p.category))];
 cat.innerHTML='<option value="all">All products</option>'+cats.map(c=>'<option>'+productEscape(c)+'</option>').join("");
 if([...cat.options].some(o=>o.value===current))cat.value=current;
 const filtered=cat.value==="all"?ps:ps.filter(p=>p.category===cat.value);
 const groups=new Map();filtered.forEach(p=>{const k=p.design_group?'group:'+p.design_group:'id:'+p.id;if(!groups.has(k))groups.set(k,p);});
 document.getElementById("products").innerHTML=[...groups.values()].map(p=>{
 const options=designChoices(p),grouped=options.length>1,available=options.reduce((n,x)=>n+Math.max(0,Number(x.stock)||0),0);
 const prices=options.map(x=>Number(x.price));const low=Math.min(...prices),high=Math.max(...prices);
 const price=low===high?money(low):money(low)+" – "+money(high);
 const title=productDisplayName(p);const id=Number(p.id);
 return '<article class="card">'+galleryMarkup(p,true)+'<div class="cardContent"><small>'+productEscape(p.category)+'</small><h3><button type="button" class="alProductName" onclick="openProduct(Number(this.closest(\'.card\').querySelector(\'.alGallery\').dataset.selected))">'+productEscape(title)+'</button></h3>'+
 '<div class="priceRow"><strong class="price">'+money(p.price)+'</strong><span class="stock">'+(p.stock>0?p.stock+" available":"Out of stock")+'</span></div>'+
 (grouped?'<p class="alDesignCount"><strong class="alSelectedDesign">'+productEscape(p.design_label||p.name)+'</strong> · '+options.length+' designs'+(low!==high?' · '+price:'')+'</p>':'')+
 '<button class="primary full" '+(available<1?'disabled':'')+' onclick="'+(grouped?'openProduct(Number(this.closest(\'.card\').querySelector(\'.alGallery\').dataset.selected))':'addToCart('+id+')')+'">'+(available<1?'Out of stock':grouped?'Choose design':'Add to cart')+'</button>'+
 (p.customizable===true?'<a class="cardMessenger" href="'+productEscape(window.alponaMessengerUrl||'https://m.me/allartscreat')+'" target="_blank" rel="noopener noreferrer"><span>কাস্টম ডিজাইনের অনুরোধ</span><span aria-hidden="true">↗</span></a>':'<p class="readyMadeNote">রেডিমেড · ছবির ডিজাইনেই পাওয়া যাবে</p>')+'</div></article>';
 }).join("");
}
function openProduct(id,photoIndex=null){
 const p=products().find(x=>Number(x.id)===Number(id));if(!p||p.active===false)return;
 window.posthog?.capture("product_viewed",{product_id:p.id,product_name:p.name,category:p.category,price:Number(p.price)});
 window.alponaTrack?.("product_view",{product_id:p.id,product_name:p.name,quantity:1,value:Number(p.price||0)});
 const choices=designChoices(p);
 const selector=choices.length>1?'<div class="alDesignPicker"><h4>Choose design</h4><div class="alDesignOptions">'+choices.map(x=>'<button type="button" class="alDesignOption" aria-pressed="'+(Number(x.id)===Number(p.id))+'" onclick="openProduct('+Number(x.id)+')"><img src="'+productEscape(x.image)+'" alt="" loading="lazy"><span>'+productEscape(x.design_label||x.name)+'</span><small>'+money(x.price)+(x.stock<1?' · Sold out':'')+'</small></button>').join("")+'</div></div>':'';
 document.getElementById("productDetails").innerHTML='<div class="productDetailGrid">'+galleryMarkup(p,false,photoIndex)+'<div><p class="kicker">'+productEscape(p.category)+'</p><h2>'+productEscape(productDisplayName(p))+'</h2><h3 class="price">'+money(p.price)+'</h3>'+selector+(p.design_label?'<p>Selected: <strong>'+productEscape(p.design_label)+'</strong></p>':'')+'<p>'+productEscape(p.description)+'</p><p class="stock">'+Math.max(0,p.stock)+' in stock</p><div id="productCouponOffers" class="couponOffers"></div><button class="primary full" '+(p.stock<1?'disabled':'')+' onclick="if(addToCart('+Number(p.id)+'))closeModal(\'productModal\')">'+(p.stock<1?'Out of stock':'Add to cart')+'</button><div id="productContactActions" class="productContactActions"></div></div></div>';
 const heading=document.getElementById("productDialogTitle");if(heading)heading.textContent=productDisplayName(p);
 window.renderProductExtras?.(p);showProductDialog();
}
function addToCart(id) {

  const productId = Number(id);

  const p = products().find(
    x => Number(x.id) === productId
  );

  if (!p || p.active === false || Number(p.stock) < 1) {
    toast("Product is unavailable");
    return;
  }

  const item = cart.find(
    x => Number(x.id) === productId
  );

  if (item && Number(item.qty) >= Number(p.stock)) { toast("No more stock available for this design"); return false; }
  if (item) {
    item.qty++;
  } else {
    cart.push({
      id: productId,
      qty: 1
    });
  }

  set("alpona_cart", cart);
// PostHog: track add to cart
if (window.posthog) {
  window.posthog.capture("add_to_cart", {
    product_id: p.id,
    product_name: p.name,
    category: p.category,
    price: Number(p.price),
    quantity: 1
  });
}
if (window.alponaTrack) {
  window.alponaTrack("add_to_cart", {
    product_id: p.id,
    product_name: p.name,
    quantity: 1,
    value: Number(p.price || 0)
  });
}
  renderCart();
  return true;
}

function removeCart(id){
  cart=cart.filter(x=>Number(x.id)!==Number(id));
  set("alpona_cart",cart);
  renderCart();
}
function renderCart(){
 const ps=products(); let total=0,count=0;
 document.getElementById("cartItems").innerHTML=cart.length?cart.map(i=>{const p=ps.find(x=>Number(x.id)===Number(i.id));if(!p)return"";total+=p.price*i.qty;count+=i.qty;return `<div class="cartItem"><img src="${productEscape(p.image)}" alt=""><div><h4>${productEscape(productDisplayName(p))}</h4><span>${i.qty} × ${money(p.price)}</span></div><button onclick="removeCart(${p.id})">×</button></div>`}).join(""):"<p>Your cart is empty.</p>";
 document.getElementById("cartTotal").textContent=money(total);document.getElementById("cartCount").textContent=count;
}
function openCart(){document.getElementById("overlay").classList.add("show");document.getElementById("cartDrawer").classList.add("show")}
function closeCart(){document.getElementById("overlay").classList.remove("show");document.getElementById("cartDrawer").classList.remove("show")}
function openCheckout() {

  if (!cart.length) {
    return toast("Your cart is empty");
  }

  console.log("CHECKOUT STARTED");

  if (window.posthog) {
    window.posthog.capture("checkout_started", {
      cart_items: cart.length
    });
  }

  if (window.alponaTrack) {
    const ps = products();
    cart.forEach(item => {
      const p = ps.find(
        product => Number(product.id) === Number(item.id)
      );
      if (!p) return;

      window.alponaTrack("checkout_started", {
        product_id: p.id,
        product_name: p.name,
        quantity: Number(item.qty || 1),
        value:
          Number(p.price || 0) *
          Number(item.qty || 1)
      });
    });
  }

  closeCart();

  document
    .getElementById("checkoutModal")
    .classList.add("show");
}
function placeOrder(e){
 e.preventDefault(); const fd=new FormData(e.target), ps=products();
 const items=cart.map(i=>{const p=ps.find(x=>x.id===i.id);return {id:i.id,name:p.name,qty:i.qty,price:p.price,cost:p.cost}});
 const subtotal=items.reduce((s,i)=>s+i.price*i.qty,0), delivery=fd.get("area")==="Inside Dhaka"?80:140, total=subtotal+delivery;
 const order={id:"ALP-"+String(Date.now()).slice(-6),date:new Date().toLocaleString(),name:fd.get("name"),phone:fd.get("phone"),address:fd.get("address"),area:fd.get("area"),payment:fd.get("payment"),items,subtotal,delivery,total,status:"New"};
 const orders=get("alpona_orders",[]);orders.unshift(order);set("alpona_orders",orders);
 items.forEach(i=>{const p=ps.find(x=>x.id===i.id);p.stock=Math.max(0,p.stock-i.qty)});set("alpona_products",ps);
 cart=[];set("alpona_cart",cart);renderCart();renderProducts();e.target.reset();closeModal("checkoutModal");
 toast("Order "+order.id+" placed"); alert("Thank you! Your order number is "+order.id+".\nTotal: "+money(total)+"\nAlpona will confirm your order.");
}
function showAdminLogin(){document.getElementById("loginModal").classList.add("show")}
function openAdmin(){document.querySelector("main").style.display="none";document.querySelector("footer").style.display="none";document.querySelector(".topbar").style.display="none";document.getElementById("adminPanel").classList.add("show");renderAdmin()}
function closeAdmin(){document.getElementById("adminPanel").classList.remove("show");document.querySelector("main").style.display="block";document.querySelector("footer").style.display="grid";document.querySelector(".topbar").style.display="flex";window.scrollTo(0,0)}
function adminLogout(){sessionStorage.removeItem("alpona_admin");closeAdmin()}
function setTab(name) {
  const tabBody = document.getElementById("tab-" + name);
  const tabButton = [...document.querySelectorAll(".adminTabs .tab")].find(button =>
    button.getAttribute("onclick")?.includes(`setTab('${name}')`)
  );

  if (!tabBody || !tabButton) {
    console.error("Admin tab is missing:", name);
    return;
  }

  document.querySelectorAll(".tabBody").forEach(body => body.classList.add("hidden"));
  document.querySelectorAll(".adminTabs .tab").forEach(button => button.classList.remove("active"));
  tabBody.classList.remove("hidden");
  tabButton.classList.add("active");
}
function renderAdmin(){
 const os=get("alpona_orders",[]), ex=get("alpona_expenses",[]), ps=products();
 const completed=os.filter(o=>!["Cancelled"].includes(o.status));
 const sales=completed.reduce((s,o)=>s+o.total,0);
 const cogs=completed.reduce((s,o)=>s+o.items.reduce((a,i)=>a+(i.cost||0)*i.qty,0),0);
 const expenses=ex.reduce((s,x)=>s+x.amount,0);
 document.getElementById("statSales").textContent=money(sales);document.getElementById("statOrders").textContent=os.length;document.getElementById("statExpenses").textContent=money(expenses);document.getElementById("statProfit").textContent=money(sales-cogs-expenses);
 document.getElementById("tab-orders").innerHTML=`<div class="panelHead"><h3>All Orders</h3></div>${os.length?`<table class="adminTable"><tr><th>Order</th><th>Customer</th><th>Total</th><th>Payment</th><th>Status</th></tr>${os.map(o=>`<tr><td><b>${o.id}</b><br><span class="muted">${o.date}</span></td><td>${o.name}<br>${o.phone}<br><span class="muted">${o.address}</span></td><td>${money(o.total)}</td><td>${o.payment}</td><td><select class="statusSelect" onchange="updateOrder('${o.id}',this.value)">${["New","Confirmed","Processing","Shipped","Delivered","Cancelled"].map(s=>`<option ${o.status===s?"selected":""}>${s}</option>`).join("")}</select></td></tr>`).join("")}</table>`:"<p>No orders yet.</p>"}`;
 document.getElementById("adminProducts").innerHTML=`<table class="adminTable"><tr><th>Product</th><th>Price</th><th>Cost</th><th>Stock</th><th></th></tr>${ps.map(p=>`<tr><td>${p.name}<br><span class="muted">${p.category}</span></td><td>${money(p.price)}</td><td>${money(p.cost)}</td><td>${p.stock}</td><td><button class="secondary" onclick="openProductForm(${p.id})">Edit</button> <button class="danger" onclick="deleteProduct(${p.id})">Delete</button></td></tr>`).join("")}</table>`;
 document.getElementById("expenseList").innerHTML=ex.length?`<table class="adminTable"><tr><th>Date</th><th>Description</th><th>Amount</th><th></th></tr>${ex.map(x=>`<tr><td>${x.date}</td><td>${x.description}</td><td>${money(x.amount)}</td><td><button class="danger" onclick="deleteExpense(${x.id})">Delete</button></td></tr>`).join("")}</table>`:"<p>No expenses entered yet.</p>";
}
function updateOrder(id,status){const os=get("alpona_orders",[]);const o=os.find(x=>x.id===id);if(o)o.status=status;set("alpona_orders",os);renderAdmin();toast("Order updated")}
function openProductForm(id){
 const f=document.getElementById("productForm");f.reset();f.elements.id.value="";
 if(id){const p=products().find(x=>x.id===id);for (const k of [
  "id",
  "name",
  "category",
  "price",
  "cost",
  "stock",
  "weight_kg",
  "image",
  "description"
]) {
  if (f.elements[k]) {
    f.elements[k].value =
      p[k] ?? (k === "weight_kg" ? 0.5 : "");
  }
}document.getElementById("productFormTitle").textContent="Edit Product"}else document.getElementById("productFormTitle").textContent="Add Product";
 document.getElementById("productFormModal").classList.add("show")
}
function saveProduct(e){e.preventDefault();const f=e.target,fd=new FormData(f),ps=products(),id=Number(fd.get("id"))||Date.now();const p={id,name:fd.get("name"),category:fd.get("category"),price:Number(fd.get("price")),cost:Number(fd.get("cost")),stock:Number(fd.get("stock")),image:fd.get("image"),description:fd.get("description")};const ix=ps.findIndex(x=>x.id===id);if(ix>=0)ps[ix]=p;else ps.push(p);set("alpona_products",ps);closeModal("productFormModal");renderProducts();renderAdmin();toast("Product saved")}
function deleteProduct(id){if(!confirm("Delete this product?"))return;set("alpona_products",products().filter(x=>x.id!==id));renderProducts();renderAdmin()}
function openExpenseForm(){document.getElementById("expenseModal").classList.add("show")}
function saveExpense(e){e.preventDefault();const fd=new FormData(e.target),ex=get("alpona_expenses",[]);ex.unshift({id:Date.now(),date:new Date().toLocaleDateString(),description:fd.get("description"),amount:Number(fd.get("amount"))});set("alpona_expenses",ex);e.target.reset();closeModal("expenseModal");renderAdmin();toast("Expense saved")}
function deleteExpense(id){set("alpona_expenses",get("alpona_expenses",[]).filter(x=>x.id!==id));renderAdmin()}

renderProducts();renderCart();
if(sessionStorage.getItem("alpona_admin")==="yes")openAdmin();
