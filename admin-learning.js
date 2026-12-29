const contentUI = (() => {
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const option = (value,label,current) => '<option value="'+esc(value)+'"'+(value===current?' selected':'')+'>'+esc(label)+'</option>';
  const button = (label,action,style='secondary',attributes='') => '<button type="button" class="'+style+'" data-action="'+action+'" '+attributes+'>'+esc(label)+'</button>';
  const date = new Intl.DateTimeFormat('vi-VN',{dateStyle:'short',timeStyle:'short'});
  const messages = {
    PORORO_FORBIDDEN:'Tài khoản này không có quyền thực hiện thao tác.',
    PORORO_INVALID_LEARNING:'Kiểm tra nội dung VI / EN, thời lượng và nguồn bài học trước khi lưu hoặc xuất bản.',
    PORORO_QUESTION_UNAVAILABLE:'Đề thi cần dùng các câu hỏi đã xuất bản và mỗi câu chỉ chọn một lần.',
    PORORO_CATALOG_STALE:'Nội dung vừa được thay đổi. Hãy tải lại danh sách trước khi tiếp tục.',
    PORORO_INVALID_BOARD:'Kiểm tra nội dung, chuyên mục, giá hoặc lý do kiểm duyệt.',
    PORORO_INVALID_VIDEO:'Hãy nhập liên kết YouTube hoặc tệp MP4 qua HTTPS.'
  };
  const error = (e) => messages[e.message] || (e.code==='PGRST202'
    ? 'Cơ sở dữ liệu cho mục này chưa được cập nhật.' : 'Chưa thực hiện được thao tác. Hãy thử lại.');
  return {esc,option,button,date,error};
})();

const pororoLearningAdmin = (() => {
  const root = document.getElementById('learning-section');
  const {esc,option,button,date,error} = contentUI;
  const names = {course:'Khóa học',question:'Ngân hàng câu hỏi',exam:'Đề thi thử',assistant:'Hỏi AI'};
  const changes = {draft:'Lưu nháp',publish:'Xuất bản',archive:'Gỡ xuất bản',restore:'Khôi phục'};
  const levels = ['Cơ bản','Trung bình','Nâng cao'];
  const subjects = ['IELTS','Toán học','Tổng hợp'];
  const emptyText = () => ({vi:'',en:''});
  const blank = {
    course:()=>({title:emptyText(),description:emptyText(),access:'all',level:'Cơ bản',chapters:[]}),
    question:()=>({prompt:emptyText(),explanation:emptyText(),subject:'IELTS',options:Array.from({length:4},emptyText),answer:0}),
    exam:()=>({title:emptyText(),passage:emptyText(),subject:'IELTS',skill:'Reading',level:'Cơ bản',minutes:15,questions:[]}),
    assistant:()=>({greeting:emptyText(),intro:emptyText(),fallback:emptyText(),suggestions:[]})
  };
  let session, entries, resources=[], shown, busy=false, generation=0;
  const editors = new Map();
  const equal = (a,b) => {
    if (Object.is(a,b)) return true;
    return Boolean(a && b && typeof a==='object' && typeof b==='object'
      && Object.keys(a).length===Object.keys(b).length && Object.keys(a).every((key)=>equal(a[key],b[key])));
  };
  const current = () => editors.get(shown);
  const entry = () => entries?.find((item)=>item.id===current()?.id);
  const dirty = () => !equal(current()?.data,entry()?.draft ?? blank[shown]());
  const label = (data) => (data.title ?? data.prompt ?? data.greeting)?.vi || (data.title ?? data.prompt ?? data.greeting)?.en || 'Chưa đặt tên';
  const read = (path) => path.split('.').reduce((value,key)=>value[key],current().data);
  const field = (name,path,mode='text',limit=120) => {
    const value = read(path);
    const control = mode==='area' ? '<textarea data-field="'+path+'" maxlength="'+limit+'" rows="3">'+esc(value)+'</textarea>'
      : '<input data-field="'+path+'" type="'+mode+'" '+(mode==='number'?'min="1" max="999"':'maxlength="'+limit+'"')+' value="'+esc(value)+'">';
    return '<label>'+esc(name)+control+'</label>';
  };
  const duo = (name,path,mode='text',limit=120) => '<div class="resource-fields">'+
    field(name+' (VI)',path+'.vi',mode,limit)+field(name+' (EN)',path+'.en',mode,limit)+'</div>';
  const select = (name,path,choices) => '<label>'+esc(name)+'<select data-field="'+path+'">'+choices.map((choice)=>{
    const [value,label] = Array.isArray(choice)?choice:[choice,choice];
    return option(value,label,read(path));
  }).join('')+'</select></label>';
  const check = (label,path) => '<label class="content-check"><input type="checkbox" data-field="'+path+'" '+(read(path)?'checked':'')+'> '+esc(label)+'</label>';
  const items = (path,render) => {
    const values = read(path);
    return values.map((item,index)=>{
      const at=path+'.'+index;
      return '<fieldset class="content-item"><legend>'+esc(label(item)||String(index+1))+'</legend><div class="admin-actions">'+
        button('↑','up','secondary','data-path="'+at+'" aria-label="Đưa lên" '+(index===0?'disabled':''))+
        button('↓','down','secondary','data-path="'+at+'" aria-label="Đưa xuống" '+(index===values.length-1?'disabled':''))+
        button('Bỏ mục','remove','secondary','data-path="'+at+'"')+'</div>'+render(item,at,index)+'</fieldset>';
    }).join('');
  };
  const resourceSelect = (path) => select('Tài liệu đính kèm',path,[['','Không có'],...resources.map((r)=>[r.id,r.content.vi.title]),
    ...(read(path) && !resources.some((r)=>r.id===read(path))?[[read(path),'Tài liệu đã gỡ xuất bản']]:[])]);

  function courseEditor() {
    return duo('Tên khóa học','title')+duo('Giới thiệu','description','area',600)+
      '<div class="resource-fields">'+select('Trình độ','level',levels)+select('Quyền học','access',[['all','Mọi người'],['members','Thành viên và bài học thử']])+'</div>'+
      items('chapters',(_,chapter)=>duo('Tên chương',chapter+'.title')+
        items(chapter+'.lessons',(_,lesson)=>duo('Tên bài',lesson+'.title')+duo('Bài giảng',lesson+'.body','area',12000)+
          '<div class="resource-fields">'+field('Thời lượng (phút)',lesson+'.minutes','number')+
          field('Link YouTube hoặc MP4',lesson+'.video','url',700)+resourceSelect(lesson+'.resource')+
          check('Cho khách học thử',lesson+'.preview')+'</div>')+
        button('Thêm bài học','add-lesson','subtle','data-path="'+chapter+'.lessons"'))+
      button('Thêm chương','add-chapter','subtle','data-path="chapters"');
  }
  function questionEditor() {
    const data=current().data;
    return select('Môn học','subject',subjects)+duo('Câu hỏi','prompt','area',1200)+
      items('options',(_,path,index)=>duo('Lựa chọn '+(index+1),path,'text',400))+
      (data.options.length<6?button('Thêm lựa chọn','add-option','subtle','data-path="options"'):'')+
      '<label>Đáp án đúng<select data-field="answer" data-number>'+data.options.map((_,i)=>option(String(i),'Lựa chọn '+(i+1),String(data.answer))).join('')+'</select></label>'+
      duo('Lời giải','explanation','area',2000);
  }
  function examEditor() {
    const questions=entries.filter((item)=>item.kind==='question' && item.published);
    return duo('Tên đề','title')+'<div class="resource-fields">'+select('Môn học','subject',subjects)+
      select('Kỹ năng','skill',[['','Không chọn'],'Reading','Listening','Writing','Speaking'])+
      select('Độ khó','level',levels)+field('Thời gian (phút)','minutes','number')+'</div>'+
      duo('Đoạn đọc chung','passage','area',16000)+
      items('questions',(_,path,index)=>select('Câu '+(index+1),path,[['','Chọn câu hỏi'],
        ...questions.map((question)=>[question.id,question.published.subject+' · '+label(question.published)]),
        ...(read(path) && !questions.some((q)=>q.id===read(path))?[[read(path),'Câu hỏi đã gỡ xuất bản']]:[])]))+
      button('Thêm câu từ ngân hàng','add-question','subtle','data-path="questions"');
  }
  function assistantEditor() {
    return duo('Lời chào','greeting','text',300)+duo('Giới thiệu','intro','area',800)+duo('Trả lời mặc định','fallback','area',1500)+
      items('suggestions',(_,path)=>duo('Câu hỏi gợi ý',path+'.prompt','text',220)+duo('Câu trả lời',path+'.answer','area',2800)+
        '<div class="resource-fields">'+resourceSelect(path+'.resource')+
        select('Trang liên quan',path+'.destination',[['','Không có'],['quiz','Thi thử'],['library','Kho tài liệu']])+'</div>')+
      button('Thêm gợi ý','add-suggestion','subtle','data-path="suggestions"');
  }
  const views = {course:courseEditor,question:questionEditor,exam:examEditor,assistant:assistantEditor};
  function selectEntry(id) {
    const item=entries.find((entry)=>entry.id===id);
    editors.set(shown,{id:item?.id ?? null,revision:item?.revision ?? null,data:structuredClone(item?.draft ?? blank[shown]())});
    render();
  }
  function previewText(data,lang) {
    if (shown==='course') return [data.description[lang],...data.chapters.flatMap((ch)=>[ch.title[lang],...ch.lessons.map((l)=>l.title[lang]+' · '+l.minutes+' min')])].join('\n');
    if (shown==='exam') return [data.passage[lang],...data.questions.flatMap((id)=>{
      const q=entries.find((e)=>e.id===id)?.published;
      return q ? [q.prompt[lang],...q.options.map((o)=>o[lang])] : [];
    })].join('\n');
    if (shown==='question') return [data.prompt[lang],...data.options.map((o)=>o[lang]),data.explanation[lang]].join('\n');
    return [data.greeting[lang],data.intro[lang],...data.suggestions.flatMap((s)=>[s.prompt[lang],s.answer[lang]]),data.fallback[lang]].join('\n');
  }
  function render() {
    if (!current()) return;
    const item=entry();
    const list=entries.filter((row)=>row.kind===shown).map((row)=>button(label(row.draft)+' · '+(row.published?'Đã xuất bản':'Bản nháp'),
      'select','secondary','data-id="'+row.id+'" aria-pressed="'+(row.id===item?.id)+'"')).join('');
    root.innerHTML='<div class="admin-grid"><form class="panel content-editor"><header class="admin-card-head"><div><h2>'+
      esc(names[shown])+'</h2><p>'+esc(item?label(item.draft):'Nội dung mới')+'</p></div></header>'+views[shown]()+
      '<div class="admin-actions"><button type="submit" class="primary" data-save-learning>Lưu nháp</button>'+
      (session.role==='admin' && item?button('Xuất bản','publish','primary','data-publish-learning')+
        (item.published?button('Gỡ xuất bản','archive'):''):'')+
      button('Xem trước VI','preview','subtle','data-locale="vi"')+button('Preview EN','preview','subtle','data-locale="en"')+'</div></form>'+
      '<aside class="admin-side"><section class="panel"><div class="admin-card-head"><h2>Danh sách</h2>'+
      (shown!=='assistant'?button('Thêm mới','new','subtle'):'')+'</div><div class="resource-list">'+list+'</div>'+button('Tải lại danh sách','reload')+'</section>'+
      '<section class="panel"><h2>Lịch sử</h2><div class="menu-history">'+
      (item?.history.map((h)=>'<div><span>'+esc(changes[h.action])+'<small>'+date.format(new Date(h.created_at))+'</small></span>'+
        button('Khôi phục bản nháp','restore','secondary','data-history="'+h.id+'"')+'</div>').join('') || '<p>Chưa có lịch sử.</p>')+'</div></section></aside></div>';
    syncActions();
  }
  function syncActions() {
    const save=root.querySelector('[data-save-learning]');
    if (save) save.disabled=!dirty();
    const publish=root.querySelector('[data-publish-learning]');
    if (publish) publish.disabled=dirty() || (shown!=='exam' && equal(entry().draft,entry().published));
  }
  function canonicalVideo(input) {
    if (!input) return '';
    try {
      const url=new URL(input);
      if (url.protocol==='https:') {
        const id=url.hostname==='youtu.be'?url.pathname.slice(1):['youtube.com','www.youtube.com','www.youtube-nocookie.com'].includes(url.hostname)
          ? url.searchParams.get('v') || url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)$/)?.[1] : '';
        if (/^[\w-]{11}$/.test(id||'')) return 'https://www.youtube-nocookie.com/embed/'+id;
        if (/\.mp4$/.test(url.pathname) && !url.username && !url.password && !url.port) return url.origin+url.pathname+url.search;
      }
    } catch {}
    throw new Error('PORORO_INVALID_VIDEO');
  }
  function stored() {
    const data=structuredClone(current().data);
    if (shown==='course') for (const chapter of data.chapters) {
      for (const lesson of chapter.lessons) lesson.video=canonicalVideo(lesson.video.trim());
    }
    return data;
  }
  async function load(preferred) {
    const version=generation;
    const [data,catalog]=await Promise.all([pororoApi.rpc('pororo_admin_learning'),pororoApi.publicCatalog().catch(()=>null)]);
    if (version!==generation) return;
    entries=data;
    resources=catalog?.resources ?? resources;
    const first=entries.find((item)=>item.kind===shown);
    selectEntry(preferred ?? current()?.id ?? first?.id);
  }
  async function act(task) {
    if(busy) return;
    const version=generation;
    busy=true; root.inert=true; session.notify('');
    try { await task(); }
    catch (e) {
      if (version===generation) session.notify(error(e),'error');
    } finally { if (version===generation) { root.inert=false;busy=false; } }
  }
  async function save(kind,historyId=null) {
    await act(async ()=>{
      const version=generation;
      const editor=current();
      const type=shown;
      const id=await pororoApi.rpc('pororo_save_learning',{entry_id:editor.id,entry_kind:type,expected_revision:editor.revision,
        change_kind:kind,content:kind==='draft'?stored():null,history_id:historyId});
      if (version!==generation) return;
      if (kind==='publish'||kind==='archive') pororoApi.announceLearning();
      editor.id=id;
      editor.revision=null;
      if (type===shown) await load(id);
      else { entries=await pororoApi.rpc('pororo_admin_learning'); editors.delete(type); }
      if (version===generation) session.notify(changes[kind]+' thành công.','success');
    });
  }
  function modify(action,path) {
    const data=current().data;
    if (action.startsWith('add-')) {
      const newId = crypto.randomUUID();
      const values={
        'add-chapter':()=>({id:newId,title:emptyText(),lessons:[]}),
        'add-lesson':()=>({id:newId,title:emptyText(),body:emptyText(),minutes:15,video:'',resource:'',preview:false}),
        'add-option':emptyText,'add-question':()=>'',
        'add-suggestion':()=>({id:newId,prompt:emptyText(),answer:emptyText(),resource:'',destination:''})
      };
      read(path).push(values[action]());
    } else {
      const last=path.lastIndexOf('.');
      const parent=path.slice(0,last);
      const array=read(parent);
      const index=Number(path.slice(last+1));
      if (action==='remove') {
        if (parent==='options' && array.length<=2) { session.notify('Một câu hỏi cần ít nhất hai lựa chọn.','error');return; }
        array.splice(index,1);
        if (parent==='options') data.answer=data.answer===index?0:data.answer>index?data.answer-1:data.answer;
      } else {
        const next=index+(action==='up'?-1:1);
        if (next<0 || next>=array.length) return;
        [array[index],array[next]]=[array[next],array[index]];
        if (parent==='options' && [index,next].includes(data.answer)) data.answer=data.answer===index?next:index;
      }
    }
    render();
  }

  root.addEventListener('input',(event)=>{
    const input=event.target;
    if (!input.dataset.field) return;
    const path=input.dataset.field.split('.');
    const key=path.pop();
    const parent=path.reduce((value,name)=>value[name],current().data);
    parent[key]=input.type==='checkbox'?input.checked:input.type==='number' || input.hasAttribute('data-number')?Number(input.value):input.value;
    syncActions();
  });
  root.addEventListener('submit',(event)=>{event.preventDefault();if(current() && dirty()) save('draft');});
  root.addEventListener('click',async (event)=>{
    const target=event.target.closest('[data-action]');
    if (!target || busy || !current()) return;
    const {action,path,id,history,locale}=target.dataset;
    if (['select','new','reload','archive','restore'].includes(action) && dirty() &&
      !await session.confirm('Bỏ thay đổi chưa lưu','Các thay đổi trong biểu mẫu sẽ bị bỏ.','Tiếp tục')) return;
    if (path) modify(action,path);
    if (action==='select'||action==='new') selectEntry(id);
    if (action==='reload') act(()=>load());
    if (action==='preview') {
      const data=current().data;
      const preview=document.getElementById('learning-preview');
      preview.querySelector('h2').textContent=(data.title??data.prompt??data.greeting)[locale] || (locale==='vi'?'Xem trước':'Preview');
      preview.querySelector('p').textContent=previewText(data,locale);
      preview.lang=locale;
      preview.showModal();
    }
    if (action==='publish' && !dirty() && await session.confirm('Xuất bản','Bản nháp đã lưu sẽ trở thành bản phát hành hiện hành.','Xuất bản')) save('publish');
    if (action==='archive' && await session.confirm('Gỡ xuất bản','Nội dung sẽ ngừng hiển thị với người học.','Gỡ xuất bản')) save('archive');
    if (action==='restore' && await session.confirm('Khôi phục bản nháp','Phiên bản đã chọn sẽ thay thế bản nháp.','Khôi phục')) save('restore',Number(history));
  });

  return {
    open(section,role,notify,confirm) {
      shown=section; session={role,notify,confirm};
      if (!entries) {
        root.textContent='Đang tải nội dung…';
        act(()=>load());
      } else if (!current()) selectEntry(entries.find((item)=>item.kind===shown)?.id);
      else render();
    },
    reset() {
      generation++; entries=undefined; resources=[];root.replaceChildren();root.inert=false;busy=false;editors.clear();
    }
  };
})();
