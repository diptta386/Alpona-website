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
                ${p.design_group ? "Edit designs" : "Edit"}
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
  let editProduct=null, editRows=null, editModeChosen=false,newModeChosen=false;
  const MAX_PHOTOS=10;
  const esc=productEscape;
  function clearPreviewUrls(){previewUrls.forEach(u=>URL.revokeObjectURL(u));previewUrls=[];}
  function ensureSupabaseUploader(){
    const form=document.getElementById("productForm");if(!form||document.getElementById("alponaPhotoUpload"))return;
    const field=form.elements.image;const label=field.closest("label");label.style.display="none";
    const holder=document.createElement("div");holder.className="alAdminGallery";
    holder.innerHTML='<label>Product photos <input id="alponaPhotoUpload" type="file" accept="image/jpeg,image/png,image/webp" multiple></label><small>Choose several photos together. Up to 10 images; maximum 2 MB each. The first gallery photo is the cover.</small><label id="alPhotoModeWrap">How should customers use these photos?<select id="alPhotoMode"><option value="gallery">Gallery — different views of one item</option><option value="designs">Design options — one purchasable design per photo</option></select></label><label id="alExistingGroupWrap">Add to an existing design collection (optional)<select id="alExistingGroup"><option value="">New collection / standalone</option></select></label><label id="alBaseDesignWrap" hidden>Name of existing design<input id="alBaseDesignName" maxlength="70" placeholder="e.g. Original red design"></label><div id="alEditModeWrap" hidden><label>How do you sell these photos?<select id="alEditMode"><option value="designs">Different price for each design</option><option value="gallery">Same product, same price / edit single item</option></select></label></div><div id="alAdminPhotoList" class="alAdminPhotoList"></div><p id="alPhotoHelp" aria-live="polite"></p>';
    label.insertAdjacentElement("afterend",holder);
    const input=document.getElementById("alponaPhotoUpload");
    input.addEventListener("change",()=>{
      const files=Array.from(input.files||[]);input.value="";
      if(files.some(f=>!["image/jpeg","image/png","image/webp"].includes(f.type)||f.size>2*1024*1024)){alert("Use JPG, PNG or WebP photos smaller than 2 MB each.");return;}
      if(editRows){
        if(editRows.length+files.length>Math.max(MAX_PHOTOS,editRows.filter(x=>x.id).length)){alert("Maximum 10 designs per collection in this editor.");return;}
        for(const file of files){const item=makeEditRow(editProduct,null,file);item.label=nextDesignLabel(editRows);editRows.push(item);}
        drawPhotos();return;
      }
      if(savedPhotos.length+pendingFiles.length+files.length>MAX_PHOTOS){alert("Maximum 10 photos per save. Remove some first.");return;}
      pendingFiles.push(...files.map(file=>({file,label:"",stock:"",price:null,cost:null,weight_kg:null})));
      if(editProduct&&!editModeChosen&&savedPhotos.length+pendingFiles.length>1){
        editRows=makeEditRows(editProduct,savedPhotos,pendingFiles);
        document.getElementById("alEditMode").value="designs";
      }
      if(!editProduct&&!newModeChosen&&pendingFiles.length>1)document.getElementById("alPhotoMode").value="designs";
      drawPhotos();
    });
    document.getElementById("alEditMode").addEventListener("change",e=>{
      if(!editProduct)return;
      editModeChosen=true;
      if(e.target.value==="designs"){editRows=makeEditRows(editProduct,savedPhotos,pendingFiles);}
      else{if(editRows&& !confirm("Switch to single-item editing? Unsaved design changes will be discarded.")){e.target.value="designs";return;}editRows=null;}
      drawPhotos();
    });
    document.getElementById("alPhotoMode").addEventListener("change",()=>{newModeChosen=true;drawPhotos();});
    document.getElementById("alExistingGroup").addEventListener("change",()=>{const key=document.getElementById("alExistingGroup").value;const p=key.startsWith("existing:")?products().find(x=>Number(x.id)===Number(key.slice(9))):products().find(x=>x.design_group===key);if(p){form.elements.name.value=p.design_group_name||p.name;form.elements.category.value=p.category;for(const k of ["price","cost","weight_kg","description"])form.elements[k].value=p[k]??"";form.elements.customizable.checked=p.customizable===true;}document.getElementById("alBaseDesignName").value="";drawPhotos();});
  }
  function makeEditRow(base,p=null,file=null,url=null){
    return {id:p?.id||null,original:p,photo:url||p?.image||null,file,label:p?.design_label||"",price:String(p?.price??base.price??""),cost:String(p?.cost??base.cost??""),stock:p?String(p.stock??0):"0",weight_kg:String(p?.weight_kg??base.weight_kg??0.5)};
  }
  function nextDesignLabel(rows){let n=1;const names=new Set(rows.map(x=>String(x.label||"").trim().toLowerCase()));while(names.has("design "+n))n++;return "Design "+n;}
  function makeEditRows(p,photos=productPhotos(p),pending=[]){
    if(p.design_group){const rows=products().filter(x=>x.design_group===p.design_group&&(x.active!==false||Number(x.id)===Number(p.id))).sort((a,b)=>Number(a.id)-Number(b.id)).map(x=>makeEditRow(p,x));for(const item of rows){if(!item.label)item.label=nextDesignLabel(rows);}return rows;}
    const urls=[...new Set([p.image,...photos].filter(Boolean))];
    const rows=urls.map((url,i)=>makeEditRow(p,i===0?p:null,null,url));
    pending.forEach(x=>rows.push(makeEditRow(p,null,x.file)));
    rows.forEach(x=>{if(!x.label)x.label=nextDesignLabel(rows);});
    return rows;
  }
  function setSharedEditFields(form,hide){
    for(const key of ["name","category","description","customizable"]){
      const field=form.elements[key];field.disabled=hide;field.closest("label").hidden=hide;
    }
    const help=form.querySelector(".customizableProductToggle + .fieldHelp");if(help)help.hidden=hide;
  }
  function drawEditRows(root){
    root.replaceChildren();
    for(const [i,item] of editRows.entries()){
      const row=document.createElement("div");row.className="alAdminPhoto alAdminVariant alEditDesignRow";
      const image=document.createElement("img");image.alt="Design "+(i+1);image.src=item.file?URL.createObjectURL(item.file):item.photo;if(item.file)previewUrls.push(image.src);row.append(image);
      const fields=document.createElement("div");fields.className="alVariantFields";row.append(fields);
      const heading=document.createElement("strong");heading.className="alVariantHeading";heading.textContent="Photo "+(i+1)+(item.id?" · Existing design":" · New design");fields.append(heading);
      function field(key,title,options={},parent=fields){
        const label=document.createElement("label");label.textContent=title;
        const input=document.createElement("input");input.required=true;for(const [k,v] of Object.entries(options))input.setAttribute(k,v);
        input.value=item[key]??"";input.setAttribute("aria-label",title+" for photo "+(i+1));input.oninput=()=>item[key]=input.value;
        label.append(input);parent.append(label);
      }
      field("price","Selling price (৳)",{type:"number",min:"0",step:"0.01",inputmode:"decimal"});
      field("label","Design name",{maxlength:"70",placeholder:"Design "+(i+1)});
      const detail=document.createElement("details");detail.className="alEditDesignMore";const summary=document.createElement("summary");summary.textContent="Cost, stock & shipping weight";detail.append(summary);const inner=document.createElement("div");inner.className="alEditDesignNumbers";detail.append(inner);
      field("cost","Cost (৳)",{type:"number",min:"0",step:"0.01",inputmode:"decimal"},inner);
      field("stock","Stock quantity",{type:"number",min:"0",max:"2147483647",step:"1",inputmode:"numeric"},inner);
      field("weight_kg","Shipping weight (kg)",{type:"number",min:"0.5",max:"10",step:"0.1",inputmode:"decimal"},inner);
      // Validate collapsed fields in JavaScript so browser validation never tries to focus a hidden input.
      inner.querySelectorAll("input").forEach(el=>el.required=false);
      if(!item.id){detail.open=true;const note=document.createElement("small");note.textContent="New designs start at 0 stock. Enter available quantity to sell.";inner.append(note);}
      fields.append(detail);
      if(item.id&&item.original?.design_group){const extras=(item.original.gallery_images||[]).filter(url=>url!==item.photo&&!editRows.some(x=>x.sourceId===item.id&&x.photo===url));if(extras.length){const split=document.createElement("button");split.type="button";split.className="secondary";split.textContent="Set separate prices for "+extras.length+" extra photo"+(extras.length===1?"":"s");split.onclick=()=>{if(editRows.length+extras.length>MAX_PHOTOS){alert("Maximum 10 designs per collection in this editor.");return;}for(const url of extras){const extra=makeEditRow(item.original,null,null,url);extra.sourceId=item.id;extra.label=nextDesignLabel(editRows);editRows.push(extra);}drawPhotos();};fields.append(split);}}
      if(!item.id){const remove=document.createElement("button");remove.type="button";remove.className="secondary";remove.textContent="Remove new design";remove.onclick=()=>{editRows.splice(i,1);drawPhotos();};fields.append(remove);}
      root.append(row);
    }
  }
  function drawPhotos(){
    clearPreviewUrls();const root=document.getElementById("alAdminPhotoList"),mode=document.getElementById("alPhotoMode").value;
    const form=document.getElementById("productForm"),editing=!!form.elements.id.value,group=document.getElementById("alExistingGroup").value;
    const variants=!!editRows||(!editing&&(mode==="designs"||!!group));
    setSharedEditFields(form,!!editRows);
    document.getElementById("alEditModeWrap").hidden=!editing;
    // Existing products and ordinary galleries continue to use the shared fields.
    for(const key of ["price","cost","stock","weight_kg"]){
      const field=form.elements[key];field.disabled=variants;
      field.closest(".two").hidden=variants;
    }
    const baseWrap=document.getElementById("alBaseDesignWrap");baseWrap.hidden=editing||!group.startsWith("existing:");document.getElementById("alBaseDesignName").required=!baseWrap.hidden;
    document.getElementById("alPhotoModeWrap").hidden=editing||!!group;
    document.getElementById("alExistingGroupWrap").hidden=editing;
    if(editRows){
      drawEditRows(root);
      document.getElementById("alPhotoHelp").textContent=editProduct.design_group?"Change the price under any photo, then save once. Add more photos to create new designs.":"Each photo becomes a separately purchasable design. The original product keeps its ID and stock; new designs start at 0 stock. Save to apply.";
      return;
    }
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
    editProduct=p;editModeChosen=false;newModeChosen=false;editRows=p&&(p.design_group||savedPhotos.length>1)?makeEditRows(p):null;
    document.getElementById("alEditMode").value=editRows?"designs":"gallery";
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
  function editRowRecord(item,base,group,title,url){
    return {...variantNumbers(item),name:title+" — "+item.label.trim(),image_url:url,design_group:group,design_group_name:title,design_label:item.label.trim()};
  }
  async function saveEditedDesigns(form){
    const base=editProduct,rows=editRows;
    const button=form.querySelector("button.primary");let locked=[],uploads=[],wrote=false;
    try{
      if(!base||!rows?.length)throw new Error("Add at least one design.");
      for(const item of rows){if(!item.label.trim()||item.label.trim().length>70)throw new Error("Enter a design name (up to 70 characters).");variantNumbers(item);}
      if(new Set(rows.map(x=>x.label.trim().toLowerCase())).size!==rows.length)throw new Error("Give every design a different name.");
      const group=base.design_group||crypto.randomUUID(),title=base.design_group_name||base.name;
      saving=true;locked=Array.from(form.querySelectorAll("input,select,textarea,button")).filter(el=>!el.disabled);locked.forEach(el=>el.disabled=true);button.textContent="Saving designs…";
      const newRecords=[];
      for(const item of rows.filter(x=>!x.id)){
        let url=item.photo;if(item.file){const uploaded=await uploadProductImage(item.file);uploads.push(uploaded);url=uploaded.url;}
        if(!url)throw new Error("Missing design photo.");
        newRecords.push({...editRowRecord(item,base,group,title,url),category:base.category,description:base.description,customizable:base.customizable===true,gallery_images:[],active:true});
      }
      // Save the original ID first when converting an old gallery. Keep its original photos until the new designs have been inserted successfully.
      for(const item of rows.filter(x=>x.id)){
        const old=item.original,record=editRowRecord(item,base,group,title,item.photo);
        const changes={};
        for(const key of ["price","cost","stock","weight_kg"]){if(Number(old[key])!==Number(record[key]))changes[key]=record[key];}
        if(!old.design_group||old.design_label!==record.design_label){for(const key of ["name","design_group","design_group_name","design_label"])changes[key]=record[key];}
        if(Object.keys(changes).length){wrote=true;let query=db.from("products").update(changes).eq("id",item.id);if(!old.design_group)query=query.is("design_group",null);if("stock" in changes)query=query.eq("stock",old.stock);
          const {error}=await query.select("id").single();if(error)throw new Error("Could not save "+item.label+". Stock or product may have changed; reopen the editor and check.");}
      }
      if(newRecords.length){wrote=true;const {error}=await db.from("products").insert(newRecords);if(error)throw error;}
      for(const item of rows.filter(x=>x.id)){const converted=new Set(rows.filter(x=>!x.id&&!x.file&&(x.sourceId===item.id||(!base.design_group&&item.id===base.id))).map(x=>x.photo));if(!converted.size)continue;const remaining=(item.original.gallery_images||[]).filter(url=>!converted.has(url));wrote=true;const {error}=await db.from("products").update({gallery_images:remaining}).eq("id",item.id).eq("design_group",group).select("id").single();if(error)throw error;}
      closeModal("productFormModal");editRows=null;editProduct=null;clearPreviewUrls();savedPhotos=[];pendingFiles=[];toast("Design prices saved");await refreshSupabaseProducts();
    }catch(error){console.error(error);if(!wrote&&uploads.length){try{await db.storage.from(BUCKET).remove(uploads.map(x=>x.path));}catch(e){console.warn(e);}}
      alert((error.message||"Could not save designs.")+(wrote?" Some changes may already have been saved. Reopen the product before trying again.":""));
      if(wrote){closeModal("productFormModal");editRows=null;editProduct=null;clearPreviewUrls();await refreshSupabaseProducts();}
    }finally{saving=false;locked.forEach(el=>el.disabled=false);button.textContent="Save Product";}
  }
  window.saveProduct=async function(event){
    event.preventDefault();if(saving)return;
    if(editRows)return saveEditedDesigns(event.target);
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
