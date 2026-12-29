const pororoCatalogAdmin = (() => {
  const byId = (id) => document.getElementById(id);
  const form = byId('resource-form');
  const homeForm = byId('featured-form');
  const fields = form.elements;
  const subjects = ['IELTS','Toán học','Ngoại ngữ','Kinh tế','Marketing','Khoa học','Khác','Tiếng Anh','Kỹ năng học tập'];
  const covers = {
    'cover-writing':'Bài viết IELTS', 'cover-marketing':'Marketing', 'cover-math':'Toán học',
    'cover-economics':'Kinh tế', 'cover-grammar':'Ngữ pháp', 'cover-english':'Ngoại ngữ',
    'cover-desk':'Bàn học', 'cover-chemistry':'Khoa học',
    english:'Tiếng Anh', marketing:'Tiếp thị', math:'Công thức Toán', study:'Học tập'
  };
  const events = {draft:'Lưu nháp',publish:'Xuất bản',archive:'Gỡ xuất bản',restore:'Khôi phục bản nháp'};
  const emptyText = () => ({title:'',description:'',body:''});
  const blank = () => ({vi:emptyText(),en:emptyText(),subject:'IELTS',art:'cover-writing',format:'TXT',attachment:null,downloads:'all'});
  let state;
  let selected;
  let attachment;
  let canPublish;
  let notify = () => {};
  let confirm;
  let busy = false;
  let generation = 0;
  let featuredVersion;
  let featuredInitial = [];
  let lastSavedId;

  const option = (value,label) => new Option(label,value);
  const caption = (item) => item.draft.vi.title || item.draft.en.title || 'Tài liệu chưa đặt tên';
  const publishedCaption = (item) => item.published.vi.title || item.published.en.title;
  function same(a,b) {
    if (Object.is(a,b)) return true;
    if (!a || !b || typeof a!=='object' || typeof b!=='object') return false;
    const keys = Object.keys(a);
    return keys.length===Object.keys(b).length && keys.every((key)=>Object.hasOwn(b,key) && same(a[key],b[key]));
  }
  const hasDraftChanges = (item) => !same(item.draft,item.published);
  const status = (item) => !item.published ? (item.history.some((event)=>event.kind==='archive')?'Đã gỡ xuất bản':'Bản nháp')
    : hasDraftChanges(item) ? 'Đã xuất bản · Có bản nháp mới' : 'Đã xuất bản';
  const formatDate = new Intl.DateTimeFormat('vi-VN',{dateStyle:'short',timeStyle:'short'});
  const messages = {
    PORORO_FORBIDDEN:'Tài khoản này không có quyền thực hiện thao tác.',
    PORORO_INVALID_RESOURCE:'Kiểm tra lại nội dung và tệp đính kèm.',
    PORORO_RESOURCE_INCOMPLETE:'Điền tiêu đề, mô tả VI / EN và thêm nội dung đọc song ngữ hoặc tệp đính kèm.',
    PORORO_CATALOG_STALE:'Dữ liệu vừa thay đổi. Sao chép nội dung đang sửa nếu cần, rồi tải bản trên máy chủ để tiếp tục.',
    PORORO_INVALID_FEATURED:'Chọn các tài liệu đã xuất bản và mỗi tài liệu chỉ chọn một lần.',
    PORORO_FILE_FORMAT:'Chọn tệp PDF hoặc TXT không quá 10 MB.',
    PORORO_FILE_UPLOAD:'Chưa tải được tệp lên. Hãy thử lại.',
    PORORO_FILE_DOWNLOAD:'Chưa tải được tệp. Hãy kiểm tra phiên đăng nhập và thử lại.',
    PORORO_CATALOG_NOT_READY:'Cơ sở dữ liệu quản lý tài liệu chưa được cập nhật.',
    PORORO_CATALOG_RELOAD:'Thay đổi đã được lưu. Bấm “Tải bản trên máy chủ” để tiếp tục.'
  };

  fields.subject.replaceChildren(...subjects.map((subject)=>option(subject,subject)));
  fields.art.replaceChildren(...Object.entries(covers).map(([value,label])=>option(value,label)));

  function draftFromForm() {
    const text = (locale) => Object.fromEntries(['title','description','body'].map((key)=>[key,fields[key+'_'+locale].value.trim()]));
    return {vi:text('vi'),en:text('en'),subject:fields.subject.value,art:fields.art.value,
      format:attachment ? attachment.slice(-3).toUpperCase() : selected?.draft.attachment ? 'TXT' : selected?.draft.format || 'TXT',
      attachment,downloads:fields.downloads.value};
  }

  function dirty() {
    return Boolean(fields.file.files[0]) || !same(draftFromForm(),selected?.draft || blank());
  }

  function renderControls() {
    const changed = dirty();
    form.querySelector('[type="submit"]').disabled = !state || !changed;
    const publish = byId('resource-publish');
    publish.hidden = !canPublish || !selected;
    publish.disabled = changed || !selected || !hasDraftChanges(selected);
    const archive = byId('resource-archive');
    archive.hidden = !canPublish || !selected?.published;
    archive.disabled = !state;
    byId('resource-file-actions').hidden = !attachment;
    byId('resource-download').disabled = selected?.draft.attachment !== attachment;
  }

  function renderPreview() {
    const locale = byId('resource-preview-language').value;
    const draft = draftFromForm();
    const content = draft[locale];
    byId('resource-preview-image').src = '/assets/'+draft.art+'.webp';
    byId('resource-preview-title').textContent = content.title;
    byId('resource-preview-description').textContent = content.description;
    byId('resource-preview-text').textContent = content.body;
    byId('resource-preview').lang = locale;
  }

  function renderResourceList() {
    const query = byId('resource-find').value.trim().toLocaleLowerCase('vi');
    const list = state.resources.filter((item)=>[caption(item),item.draft.en.title,item.draft.subject]
      .some((field)=>field.toLocaleLowerCase('vi').includes(query)));
    byId('resource-list').replaceChildren(...list.map((item)=>{
      const button = document.createElement('button');
      const label = document.createElement('strong');
      const meta = document.createElement('small');
      button.type = 'button';
      button.dataset.resource = item.id;
      button.setAttribute('aria-pressed',selected?.id===item.id);
      label.textContent = caption(item);
      meta.textContent = status(item);
      button.append(label,meta);
      return button;
    }));
    if (!list.length) byId('resource-list').textContent = 'Chưa tìm thấy tài liệu.';
  }

  function renderHistory() {
    const history = selected?.history || [];
    byId('resource-history').replaceChildren(...history.map((event)=>{
      const row = document.createElement('div');
      const label = document.createElement('span');
      const date = document.createElement('small');
      const button = document.createElement('button');
      label.textContent = events[event.kind];
      date.textContent = formatDate.format(new Date(event.created_at));
      label.append(date);
      button.type = 'button';
      button.className = 'secondary';
      button.dataset.restoreResource = event.id;
      button.textContent = 'Khôi phục';
      row.append(label,button);
      return row;
    }));
    if (!history.length) byId('resource-history').textContent = 'Chưa có lần chỉnh sửa nào.';
  }

  function selectResource(id) {
    selected = state.resources.find((item)=>item.id===id);
    const content = selected?.draft || blank();
    form.reset();
    fields.subject.value = content.subject;
    fields.art.value = content.art;
    fields.downloads.value = content.downloads;
    for (const locale of ['vi','en']) {
      for (const key of ['title','description','body']) fields[key+'_'+locale].value = content[locale][key];
    }
    attachment = content.attachment;
    byId('resource-title').textContent = selected ? caption(selected) : 'Tài liệu mới';
    byId('resource-state').textContent = selected ? status(selected)+' · Phiên bản '+selected.revision : 'Điền nội dung VI / EN.';
    renderControls();
    renderPreview();
    renderHistory();
    renderResourceList();
  }

  function homeChoices() {
    return [...byId('featured-options').querySelectorAll('select')].map((select)=>select.value);
  }

  function renderFeatured(choices = state.featured.resources) {
    const items = state.resources.filter((item)=>item.published);
    const controls = [0,1,2].map((index)=>{
      const label = document.createElement('label');
      label.textContent = 'Vị trí '+(index+1);
      const select = document.createElement('select');
      select.append(option('','Không chọn'),...items.map((item)=>option(item.id,publishedCaption(item))));
      select.value = items.some((item)=>item.id===choices[index]) ? choices[index] : '';
      select.disabled = !canPublish;
      label.append(select);
      return label;
    });
    byId('featured-options').replaceChildren(...controls);
    byId('featured-save').hidden = !canPublish;
    byId('featured-save').disabled = same(homeChoices(),featuredInitial);
  }

  function syncFeatured() {
    featuredVersion = state.featured.revision;
    renderFeatured();
    featuredInitial = homeChoices();
    byId('featured-save').disabled = true;
  }

  async function load(version, id, resetHome) {
    const next = await pororoApi.rpc('pororo_admin_catalog');
    if (version !== generation) return;
    const choices = homeChoices();
    state = next;
    if (resetHome || same(choices,featuredInitial)) syncFeatured(); else renderFeatured(choices);
    lastSavedId = undefined;
    selectResource(id);
  }

  async function run(task) {
    if (busy) return;
    busy = true;
    const version = generation;
    const sections = [byId('catalog-section'),byId('featured-section')];
    for (const section of sections) section.inert = true;
    notify('');
    try { await task(version); }
    catch (error) {
      if (version === generation) notify(messages[error.message] || (error.code==='PGRST202'
        ? messages.PORORO_CATALOG_NOT_READY : 'Chưa thực hiện được thao tác. Hãy thử lại.'),'error');
    } finally {
      if (version === generation) {
        busy = false;
        for (const section of sections) section.inert = false;
      }
    }
  }

  async function checkDiscard() {
    return !dirty() || await confirm('Bỏ thay đổi chưa lưu','Bản nháp trên máy chủ sẽ được giữ lại.','Bỏ thay đổi');
  }

  async function reload() {
    const hasHomeDraft = !same(homeChoices(),featuredInitial);
    if ((dirty() || hasHomeDraft) && !await confirm('Tải bản trên máy chủ','Các thay đổi chưa lưu sẽ bị bỏ.','Tải lại')) return;
    await run((version)=>load(version,lastSavedId ?? selected?.id,true));
  }

  async function saveFile() {
    const file = fields.file.files[0];
    if (!file) return;
    const extension = file.name.split('.').at(-1).toLowerCase();
    if (!['pdf','txt'].includes(extension) || !file.size || file.size>10485760) throw new Error('PORORO_FILE_FORMAT');
    const path = crypto.randomUUID()+'.'+extension;
    const storage = (await pororoApi.client()).storage.from(pororoApi.resourceBucket);
    const {error} = await storage.upload(path,file,{contentType:extension==='pdf'?'application/pdf':'text/plain'});
    if (error) throw new Error('PORORO_FILE_UPLOAD');
    attachment = path;
    fields.file.value = '';
    renderControls();
  }

  async function change(kind, historyId = null) {
    await run(async (version)=>{
      if (kind==='draft') await saveFile();
      if (version !== generation) return;
      const id = await pororoApi.rpc('pororo_save_resource',{
        resource_id:selected?.id ?? null,expected_revision:selected?.revision ?? null,
        change_kind:kind,content:kind==='draft'?draftFromForm():null,history_id:historyId
      });
      if (version !== generation) return;
      if (kind==='publish' || kind==='archive') pororoApi.announceCatalog();
      try { await load(version,id,false); }
      catch {
        if (version !== generation) return;
        lastSavedId = id;
        state = undefined;
        byId('featured-save').disabled = true;
        renderControls();
        throw new Error('PORORO_CATALOG_RELOAD');
      }
      if (version === generation) notify(events[kind]+' thành công.','success');
    });
  }

  form.addEventListener('input',()=>{renderControls();renderPreview();});
  form.addEventListener('submit',(event)=>{event.preventDefault();if (state && dirty()) change('draft');});
  byId('resource-preview-language').addEventListener('change',renderPreview);
  byId('resource-new').addEventListener('click',async ()=>{if (state && await checkDiscard()) selectResource();});
  byId('resource-find').addEventListener('input',()=>{if (state) renderResourceList();});
  byId('resource-list').addEventListener('click',async (event)=>{
    const id = event.target.closest('[data-resource]')?.dataset.resource;
    if (id && id!==selected?.id && await checkDiscard()) selectResource(id);
  });
  byId('resource-reload').addEventListener('click',reload);
  byId('featured-reload').addEventListener('click',reload);
  byId('resource-detach').addEventListener('click',()=>{attachment=null;fields.file.value='';renderControls();});
  byId('resource-download').addEventListener('click',()=>run(async (version)=>{
    const blob = await pororoApi.resourceFile(attachment).catch(()=>{throw new Error('PORORO_FILE_DOWNLOAD');});
    if (version===generation) pororoApi.saveBlob(blob,selected.id+'.'+attachment.split('.').at(-1));
  }));
  byId('resource-publish').addEventListener('click',async ()=>{
    if (canPublish && selected && !dirty() && await confirm('Xuất bản tài liệu','Bản nháp đã lưu sẽ xuất hiện trong Kho tài liệu.','Xuất bản')) await change('publish');
  });
  byId('resource-archive').addEventListener('click',async ()=>{
    if (state && canPublish && selected?.published && await checkDiscard()
      && await confirm('Gỡ xuất bản','Tài liệu sẽ được gỡ khỏi Kho tài liệu và Trang chủ. Bản nháp vẫn có thể chỉnh sửa.','Gỡ xuất bản')) await change('archive');
  });
  byId('resource-history').addEventListener('click',async (event)=>{
    const id = event.target.closest('[data-restore-resource]')?.dataset.restoreResource;
    if (id && await checkDiscard() && await confirm('Khôi phục bản nháp','Phiên bản được chọn sẽ thay thế bản nháp.','Khôi phục')) await change('restore',Number(id));
  });
  homeForm.addEventListener('change',()=>{byId('featured-save').disabled=same(homeChoices(),featuredInitial);});
  homeForm.addEventListener('submit',async (event)=>{
    event.preventDefault();
    if (!canPublish || !state || !await confirm('Cập nhật Trang chủ','Các tài liệu đã chọn sẽ xuất hiện trong mục Kho tài liệu ở Trang chủ.','Cập nhật')) return;
    await run(async (version)=>{
      await pororoApi.rpc('pororo_set_home_resources',{expected_revision:featuredVersion,resource_ids:homeChoices().filter(Boolean)});
      if (version !== generation) return;
      pororoApi.announceCatalog();
      const next = await pororoApi.rpc('pororo_admin_catalog').catch(()=>{
        if (version===generation) byId('featured-save').disabled = true;
        throw new Error('PORORO_CATALOG_RELOAD');
      });
      if (version === generation) {
        state = next;
        syncFeatured();
        notify('Đã cập nhật tài liệu nổi bật trên Trang chủ.','success');
      }
    });
  });
  byId('resource-preview').addEventListener('toggle',()=>{if(state) renderPreview();});

  return {
    open(role, notice, ask) {
      canPublish = role==='admin';
      notify = notice;
      confirm = ask;
      if (!state) run((version)=>load(version,lastSavedId,true));
    },
    reset() {
      generation++;
      state = selected = undefined;
      lastSavedId = undefined;
      busy = false;
      attachment = null;
      form.reset();
      homeForm.reset();
      for (const id of ['resource-list','resource-history','featured-options']) byId(id).replaceChildren();
      for (const id of ['catalog-section','featured-section']) byId(id).inert = false;
    }
  };
})();
