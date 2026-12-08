/*
  ALPONA SUPABASE PRODUCTS
  Put this file AFTER image-upload-patch.js in index.html
*/

(function () {

  const BUCKET = "product-images";


  // -----------------------------------
  // Convert Supabase product to the
  // format your old website understands
  // -----------------------------------

  function convertProduct(p) {

    return {
      id: Number(p.id),
      name: p.name,
      category: p.category || "",
      description: p.description || "",
      price: Number(p.price || 0),
      cost: Number(p.cost || 0),
      stock: Number(p.stock || 0),
      weight_kg: Number(p.weight_kg || 0.5),
      customizable: p.customizable === true,

      // Your old website expects "image"
      image: p.image_url || "assets/logo.jpeg",
      gallery_images: Array.isArray(p.gallery_images) ? p.gallery_images : [],
      design_group: p.design_group || null,
      design_group_name: p.design_group_name || null,
      design_label: p.design_label || null,

      active: p.active !== false
    };

  }


  // -----------------------------------
  // Save Supabase products into your
  // existing local cache
  // -----------------------------------

  function saveProductCache(rows) {

    const converted =
      (rows || []).map(convertProduct);

    localStorage.setItem(
      "alpona_products",
      JSON.stringify(converted)
    );

    return converted;

  }


  // -----------------------------------
  // Load products from Supabase
  // -----------------------------------

  async function loadSupabaseProducts() {

    const { data, error } = await db
      .from("products")
      .select("*")
      .order("id", { ascending: true });

    if (error) {

      console.error(
        "Could not load Supabase products:",
        error
      );

      return null;
    }

    return data || [];

  }


  async function refreshSupabaseProducts() {

    const rows =
      await loadSupabaseProducts();

    if (rows === null) return;

    /*
      IMPORTANT:
      If database is still empty,
      don't remove your current products.
    */

    if (rows.length === 0) return;

    saveProductCache(rows);

    renderProducts();
    renderCart();

    renderAdminProducts(rows);

  }


  // -----------------------------------
  // Owner Products table
  // -----------------------------------

  function renderAdminProducts(rows) {

    const container =
      document.getElementById("adminProducts");

    if (!container) return;

    if (!rows || !rows.length) {

      container.innerHTML =
        "<p>No products yet.</p>";

      return;
    }


    container.innerHTML = `

      <table class="adminTable">

        <tr>
          <th>Product</th>
          <th>Price</th>
          <th>Cost</th>
          <th>Stock</th>
          <th></th>
        </tr>

        ${rows.map(p => `

          <tr>

            <td>

              <b>${p.name}</b>

              <br>

              <span class="muted">
                ${p.category || ""}
              </span>

            </td>

            <td>
              ${money(p.price)}
            </td>

            <td>
              ${money(p.cost)}
            </td>

            <td>
              ${p.stock}
            </td>

            <td>

              <button
                class="secondary"
                onclick="openProductForm(${p.id})"
              >
                Edit
              </button>

              <button
                class="danger"
                onclick="deleteProduct(${p.id})"
              >
                Delete
              </button>

            </td>

          </tr>

        `).join("")}

      </table>
    `;

  }


  // -----------------------------------
  // Import your existing products once
  // if Supabase products table is empty
  // -----------------------------------

  async function importExistingProducts() {

    const rows =
      await loadSupabaseProducts();

    if (rows === null) return;

    if (rows.length > 0) {

      saveProductCache(rows);

      renderProducts();

      renderAdminProducts(rows);

      return;
    }


    const existingProducts =
      products();


    if (!existingProducts.length) return;


    const records =
      existingProducts.map(p => ({

        id: Number(p.id),

        name: p.name,

        category: p.category || "",

        description:
          p.description || "",

        price:
          Number(p.price || 0),

        cost:
          Number(p.cost || 0),

        stock:
          Number(p.stock || 0),

        image_url:
          p.image || "assets/logo.jpeg",

        active: true

      }));


    const { error } = await db
      .from("products")
      .insert(records);


    if (error) {

      console.error(
        "Product import error:",
        error
      );

      alert(
        "Could not import your existing products into Supabase."
      );

      return;
    }


    console.log(
      "Existing Alpona products imported to Supabase."
    );


    await refreshSupabaseProducts();

  }



  // -----------------------------------
  // Add real image uploader
  // -----------------------------------

  let savedPhotos=[], pendingFiles=[], previewUrls=[], saving=false;
  const MAX_PHOTOS=10;
  const esc=productEscape;
  function clearPreviewUrls(){previewUrls.forEach(u=>URL.revokeObjectURL(u));previewUrls=[];}
  function ensureSupabaseUploader(){
    const form=document.getElementById("productForm");if(!form||document.getElementById("alponaPhotoUpload"))return;
    const field=form.elements.image;const label=field.closest("label");label.style.display="none";
    const holder=document.createElement("div");holder.className="alAdminGallery";
    holder.innerHTML='<label>Product photos <input id="alponaPhotoUpload" type="file" accept="image/jpeg,image/png,image/webp" multiple></label><small>Choose several photos together. Up to 10 images; maximum 2 MB each. The first gallery photo is the cover.</small><label id="alPhotoModeWrap">How should customers use these photos?<select id="alPhotoMode"><option value="gallery">Gallery — different views of one item</option><option value="designs">Design options — one purchasable design per photo</option></select></label><label id="alExistingGroupWrap">Add to an existing design collection (optional)<select id="alExistingGroup"><option value="">New collection / standalone</option></select></label><label id="alBaseDesignWrap" hidden>Name of existing design<input id="alBaseDesignName" maxlength="70" placeholder="e.g. Original red design"></label><div id="alAdminPhotoList" class="alAdminPhotoList"></div><p id="alPhotoHelp" aria-live="polite"></p>';
    label.insertAdjacentElement("afterend",holder);
    const input=document.getElementById("alponaPhotoUpload");
    input.addEventListener("change",()=>{
      const files=Array.from(input.files||[]);input.value="";
      if(files.some(f=>!["image/jpeg","image/png","image/webp"].includes(f.type)||f.size>2*1024*1024)){alert("Use JPG, PNG or WebP photos smaller than 2 MB each.");return;}
      if(savedPhotos.length+pendingFiles.length+files.length>MAX_PHOTOS){alert("Maximum 10 photos per save. Remove some first.");return;}
      pendingFiles.push(...files.map(file=>({file,label:"",stock:"",price:null,cost:null,weight_kg:null})));drawPhotos();
    });
    document.getElementById("alPhotoMode").addEventListener("change",drawPhotos);
    document.getElementById("alExistingGroup").addEventListener("change",()=>{const key=document.getElementById("alExistingGroup").value;const p=key.startsWith("existing:")?products().find(x=>Number(x.id)===Number(key.slice(9))):products().find(x=>x.design_group===key);if(p){form.elements.name.value=p.design_group_name||p.name;form.elements.category.value=p.category;for(const k of ["price","cost","weight_kg","description"])form.elements[k].value=p[k]??"";form.elements.customizable.checked=p.customizable===true;}document.getElementById("alBaseDesignName").value="";drawPhotos();});
  }
  function drawPhotos(){
    clearPreviewUrls();const root=document.getElementById("alAdminPhotoList"),mode=document.getElementById("alPhotoMode").value;
    const form=document.getElementById("productForm"),editing=!!form.elements.id.value,group=document.getElementById("alExistingGroup").value;
    const variants=!editing&&(mode==="designs"||!!group);
    // Existing products and ordinary galleries continue to use the shared fields.
    for(const key of ["price","cost","stock","weight_kg"]){
      const field=form.elements[key];field.disabled=variants;
      field.closest(".two").hidden=variants;
    }
    const baseWrap=document.getElementById("alBaseDesignWrap");baseWrap.hidden=editing||!group.startsWith("existing:");document.getElementById("alBaseDesignName").required=!baseWrap.hidden;
    document.getElementById("alPhotoModeWrap").hidden=editing||!!group;
    document.getElementById("alExistingGroupWrap").hidden=editing;
    root.replaceChildren();
    const draw=(item,index,isNew)=>{
      const row=document.createElement("div");row.className="alAdminPhoto";
      const image=document.createElement("img");image.alt="";image.src=isNew?URL.createObjectURL(item.file):item;if(isNew)previewUrls.push(image.src);row.append(image);
      const fields=document.createElement("div");row.append(fields);
      if(variants&&isNew){
        row.classList.add("alAdminVariant");fields.classList.add("alVariantFields");
        const heading=document.createElement("strong");heading.className="alVariantHeading";heading.textContent="Design "+(index+1);fields.append(heading);
        const makeField=(key,title,options={})=>{
          const label=document.createElement("label");label.textContent=title;
          const input=document.createElement("input");input.required=true;
          for(const [attr,value] of Object.entries(options))input.setAttribute(attr,value);
          input.setAttribute("aria-label",title+" for design "+(index+1));
          input.value=item[key]??"";input.oninput=()=>{item[key]=input.value;};
          label.append(input);fields.append(label);
        };
        for(const key of ["price","cost","weight_kg"]){
          if(item[key]===null)item[key]=form.elements[key].value|| (key==="weight_kg"?"0.5":"");
        }
        makeField("label","Design name",{maxlength:"70",placeholder:"e.g. Red lotus"});
        makeField("price","Selling price (৳)",{type:"number",min:"0",step:"0.01",inputmode:"decimal",placeholder:"1200"});
        makeField("cost","Cost (৳)",{type:"number",min:"0",step:"0.01",inputmode:"decimal",placeholder:"650"});
        makeField("stock","Stock quantity",{type:"number",min:"0",max:"2147483647",step:"1",inputmode:"numeric",placeholder:"5"});
        makeField("weight_kg","Shipping weight (kg)",{type:"number",min:"0.5",max:"10",step:"0.1",inputmode:"decimal",placeholder:"0.5"});
      }else{
        const title=document.createElement("span");title.textContent=(preferredFile?isNew&&preferredFile===item:(!isNew&&index===0)||(isNew&&!savedPhotos.length&&index===0))?"Cover photo":"Gallery photo";fields.append(title);
        if(index>0||isNew&&savedPhotos.length||(!isNew&&preferredFile)){const cover=document.createElement("button");cover.type="button";cover.textContent="Make cover";cover.className="secondary";cover.onclick=()=>{if(isNew){const first=pendingFiles.splice(index,1)[0];if(savedPhotos.length){const old=savedPhotos.splice(0);pendingFiles.unshift(first); // keep existing images, new cover via explicit marker
          savedPhotos.push(...old); preferredFile=first;
        }else{pendingFiles.unshift(first);preferredFile=null;}}else{savedPhotos.unshift(savedPhotos.splice(index,1)[0]);preferredFile=null;}drawPhotos();};fields.append(cover);}
      }
      const remove=document.createElement("button");remove.type="button";remove.className="secondary";remove.textContent="Remove";remove.onclick=()=>{if(isNew){if(preferredFile===item)preferredFile=null;pendingFiles.splice(index,1);}else savedPhotos.splice(index,1);drawPhotos();};fields.append(remove);root.append(row);
    };
    savedPhotos.forEach((item,i)=>draw(item,i,false));pendingFiles.forEach((item,i)=>draw(item,i,true));
    document.getElementById("alPhotoHelp").textContent=variants?"Set the selling price, cost, stock and shipping weight for each design. Each design is saved separately under this collection; you can edit it later.":preferredFile?"The selected new photo will be the cover. Existing photos are retained.":"Photos show the same item. Existing photos stay unless removed.";
  }
  let preferredFile=null;
  async function uploadProductImage(file){
    const path="products/"+crypto.randomUUID()+"-"+file.name.replace(/[^a-zA-Z0-9._-]/g,"-");
    const {error}=await db.storage.from(BUCKET).upload(path,file,{cacheControl:"3600",upsert:false,contentType:file.type});
    if(error)throw new Error("Could not upload "+file.name+": "+error.message);
    const {data}=db.storage.from(BUCKET).getPublicUrl(path);
    return {url:data.publicUrl,path};
  }
  const oldOpenProductForm=window.openProductForm;
  window.openProductForm=function(id){
    if(saving)return;
    oldOpenProductForm(id);ensureSupabaseUploader();
    const p=id?products().find(x=>Number(x.id)===Number(id)):null;
    const form=document.getElementById("productForm");form.elements.customizable.checked=p?.customizable===true;
    savedPhotos=p?productPhotos(p):[];pendingFiles=[];preferredFile=null;
    document.getElementById("alponaPhotoUpload").value="";
    document.getElementById("alPhotoMode").value="gallery";
    const groups=new Map();products().filter(x=>x.active!==false&&x.design_group).forEach(x=>groups.set(x.design_group,x.design_group_name||x.name));
    const select=document.getElementById("alExistingGroup");select.replaceChildren(new Option("New collection / standalone",""));groups.forEach((name,key)=>select.add(new Option(name,key)));products().filter(x=>x.active!==false&&!x.design_group).forEach(x=>select.add(new Option("Add designs to: "+x.name,"existing:"+x.id)));select.value="";document.getElementById("alBaseDesignName").value="";
    drawPhotos();
  };
  function variantNumbers(item){
    const read=(key,title,min,max,integer=false,scale=100)=>{
      const raw=String(item[key]??"").trim(),n=Number(raw);
      if(!raw||!Number.isFinite(n)||n<min||n>max||(integer&&!Number.isInteger(n))||(!integer&&Math.abs(n*scale-Math.round(n*scale))>1e-6))throw new Error("Enter a valid "+title+" for "+(item.label.trim()||"each design")+".");
      return n;
    };
    return {price:read("price","selling price",0,999999999999),cost:read("cost","cost",0,999999999999),stock:read("stock","stock quantity",0,2147483647,true),weight_kg:read("weight_kg","shipping weight (0.5–10 kg, in 0.1 kg steps)",0.5,10,false,10)};
  }
  window.saveProduct=async function(event){
    event.preventDefault();if(saving)return;
    const form=event.target,fd=new FormData(form),id=Number(fd.get("id"))||null;
    const old=id?products().find(p=>Number(p.id)===id):null;
    const groupKey=document.getElementById("alExistingGroup")?.value||"";
    const existingBase=groupKey.startsWith("existing:")?products().find(p=>Number(p.id)===Number(groupKey.slice(9))&&!p.design_group):null;
    const selectedGroup=existingBase||(groupKey?products().find(p=>p.design_group===groupKey):null);
    const existingLabel=String(document.getElementById("alBaseDesignName")?.value||"").trim();
    const variants=!id&&(document.getElementById("alPhotoMode")?.value==="designs"||!!selectedGroup);
    const name=String(fd.get("name")||"").trim();
    const button=form.querySelector("button.primary");const uploads=[];
    let saved=false,dbWriteStarted=false;let locked=[];let designValues=[];
    try{
      if(id&&!old)throw new Error("Product no longer available. Reopen the form.");
      if(groupKey&&!selectedGroup)throw new Error("Collection changed. Reopen the form.");
      if(variants){
        if(existingBase&&(!existingLabel||pendingFiles.some(x=>x.label.trim().toLowerCase()===existingLabel.toLowerCase())))throw new Error("Give the existing design a unique name.");
        if(!pendingFiles.length)throw new Error("Select at least one design photo.");
        if(pendingFiles.some(x=>!x.label.trim()||x.label.trim().length>70))throw new Error("Enter a name (up to 70 characters) for every design.");
        designValues=pendingFiles.map(variantNumbers);
        if(new Set(pendingFiles.map(x=>x.label.trim().toLowerCase())).size!==pendingFiles.length)throw new Error("Use different names for each design.");
        if(selectedGroup&&pendingFiles.some(x=>products().some(p=>p.design_group===groupKey&&String(p.design_label||"").toLowerCase()===x.label.trim().toLowerCase())))throw new Error("A design with that name already exists in this collection.");
        if(selectedGroup&&selectedGroup.category!==String(fd.get("category")))throw new Error("Use the existing collection's category.");
      }
      if(!variants&&!savedPhotos.length&&!pendingFiles.length)throw new Error("Add at least one photo.");
      if(!name)throw new Error("Enter a product name.");
      saving=true;locked=Array.from(form.querySelectorAll("input,select,textarea,button")).filter(el=>!el.disabled);locked.forEach(el=>el.disabled=true);button.textContent="Uploading photos…";
      const base={customizable:fd.get("customizable")==="on",name,category:String(fd.get("category")),description:String(fd.get("description")),price:Number(fd.get("price")),cost:Number(fd.get("cost")),stock:Number(fd.get("stock")),weight_kg:Math.max(.5,Number(fd.get("weight_kg")||.5)),active:old?old.active!==false:true};
      for(const item of pendingFiles)uploads.push(await uploadProductImage(item.file));
      button.textContent="Saving product…";
      if(variants){
        const group=existingBase?crypto.randomUUID():selectedGroup?groupKey:crypto.randomUUID(),title=selectedGroup?(selectedGroup.design_group_name||selectedGroup.name):name;
        if(existingBase){dbWriteStarted=true;const result=await db.from("products").update({design_group:group,design_group_name:title,design_label:existingLabel,name:title+" — "+existingLabel}).eq("id",existingBase.id).is("design_group",null).select("id").single();if(result.error)throw result.error;}
        const records=pendingFiles.map((x,i)=>({...base,...designValues[i],name:title+" — "+x.label.trim(),image_url:uploads[i].url,gallery_images:[],design_group:group,design_group_name:title,design_label:x.label.trim()}));
        dbWriteStarted=true;const {error}=await db.from("products").insert(records);if(error)throw error;
      }else{
        const urls=[...savedPhotos,...uploads.map(x=>x.url)];
        if(preferredFile){const index=pendingFiles.indexOf(preferredFile);if(index>=0){const url=uploads[index].url;urls.splice(urls.indexOf(url),1);urls.unshift(url);}}
        const record={...base,image_url:urls[0],gallery_images:urls.slice(1),design_group:old?.design_group||null,design_group_name:old?.design_group_name||null,design_label:old?.design_label||null};
        dbWriteStarted=true;const result=id?await db.from("products").update(record).eq("id",id):await db.from("products").insert(record);if(result.error)throw result.error;
      }
      saved=true;closeModal("productFormModal");clearPreviewUrls();savedPhotos=[];pendingFiles=[];preferredFile=null;toast("Product photos saved");await refreshSupabaseProducts();
    }catch(error){console.error(error);if(!saved&&!dbWriteStarted&&uploads.length){try{await db.storage.from(BUCKET).remove(uploads.map(x=>x.path));}catch(e){console.warn(e);}}alert((error.message||"Could not save product.")+(dbWriteStarted&&!saved?" Check the product list before retrying.":""));if(dbWriteStarted&&!saved)await refreshSupabaseProducts();}
    finally{saving=false;locked.forEach(el=>el.disabled=false);button.textContent="Save Product";}
  };

  // -----------------------------------
  // DELETE PRODUCT FROM SUPABASE
  // -----------------------------------

  window.deleteProduct =
    async function (id) {

      if (
        !confirm(
          "Delete this product?"
        )
      ) {

        return;

      }


      const { error } =
        await db
          .from("products")
          .delete()
          .eq("id", id);


      if (error) {

        console.error(error);

        alert(
          "Could not delete product."
        );

        return;

      }


      toast(
        "Product deleted"
      );


      await refreshSupabaseProducts();

  };



  // -----------------------------------
  // When Owner Dashboard opens
  // -----------------------------------

  const previousOpenAdmin =
    window.openAdmin;


  window.openAdmin =
    function () {

      previousOpenAdmin();

      /*
        If Supabase is empty,
        copy your current website
        products there one time.
      */

      setTimeout(
        importExistingProducts,
        300
      );

  };



  // -----------------------------------
  // Public storefront load
  // -----------------------------------

  async function startProducts() {

    await refreshSupabaseProducts();

  }


  if (
    document.readyState ===
    "loading"
  ) {

    document.addEventListener(
      "DOMContentLoaded",
      startProducts
    );

  } else {

    startProducts();

  }

})();
