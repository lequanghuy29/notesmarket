const pororoBoardAdmin = (() => {
  const root=document.getElementById('board-section');
  const {esc,option,button,date,error}=contentUI;
  const views={qa:'Hỏi đáp',community:'Cộng đồng',market:'Mua bán',reply:'Trả lời'};
  const statuses={pending:'Chờ duyệt',published:'Đã duyệt',hidden:'Đã ẩn',rejected:'Đã từ chối'};
  const actions={publish:'Duyệt đăng',reject:'Từ chối',hide:'Ẩn nội dung',organize:'Lưu phân loại',resolve:'Đóng báo cáo'};
  const categories=['Hỏi đáp','Chia sẻ tài liệu','Tài liệu cần tìm','Kinh nghiệm học','Review khóa học'];
  const subjects=['IELTS','Toán học','Ngoại ngữ','Kinh tế','Marketing','Khoa học','Khác','Tiếng Anh','Kỹ năng học tập'];
  let session, rows=[], filter='pending',kind='',selected='',busy=false,generation=0;
  const itemLabel=(row)=>row.content.title || row.content.body.slice(0,96);
  function editor(item) {
    const data=item.content;
    const edit=item.editable && session.role==='admin' && item.kind!=='reply';
    const field=(key,label,area=false)=>'<label>'+label+(area?'<textarea name="'+key+'" maxlength="2000">'+esc(data[key])+'</textarea>':
      '<input name="'+key+'" maxlength="140" value="'+esc(data[key])+'">')+'</label>';
    return '<form class="panel moderation-form"><h2>'+esc(itemLabel(item))+'</h2><span>'+esc(item.name)+' · '+
      views[item.kind]+' · '+statuses[item.status]+(item.parent?' · Phản hồi bài '+esc(item.parent):'')+'</span><p>'+esc(data.body)+'</p>'+
      (item.kind==='market'?'<p>'+new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND'}).format(data.price)+'</p>':'')+
      (item.note?'<p>'+esc(item.note)+'</p>':'')+
      (item.reports.length?'<section><h3>Báo cáo chưa xử lý</h3>'+item.reports.map((r)=>'<p>'+esc(r.reason)+' · '+date.format(new Date(r.created_at))+'</p>').join('')+'</section>':'')+
      (item.kind!=='reply'?'<label>Chuyên mục<select name="category">'+(item.kind==='market'?subjects:categories)
        .map((category)=>option(category,category,data.category)).join('')+'</select></label>'+
        '<label class="content-check"><input type="checkbox" name="pinned" '+(item.pinned?'checked':'')+'> Ghim nội dung</label>':'')+
      (item.kind==='qa'?'<label class="content-check"><input type="checkbox" name="answered" '+(item.answered?'checked':'')+'> Đã giải đáp</label>':'')+
      (edit?'<details><summary>Sửa nội dung mẫu</summary><div class="resource-fields">'+field('title','Tiêu đề VI')+field('title_en','Tiêu đề EN')+
        field('body','Nội dung VI',true)+field('body_en','Nội dung EN',true)+'</div>'+
        (item.kind==='market'?'<label>Giá (₫)<input name="price" type="number" min="1000" max="100000000" value="'+data.price+'"></label>':'')+'</details>':'')+
      '<label>Lý do khi ẩn hoặc từ chối<textarea name="note" maxlength="500"></textarea></label><div class="admin-actions">'+
      (item.status!=='published'?button('Duyệt đăng','publish','primary'):button('Ẩn nội dung','hide'))+
      (item.status==='pending'?button('Từ chối','reject'):'')+
      (item.kind!=='reply'?button('Lưu phân loại','organize','subtle'):'')+
      (item.reports.length?button('Đóng báo cáo','resolve','subtle'):'')+'</div>'+
      (item.history.length?'<details><summary>Lịch sử xử lý</summary>'+item.history.map((h)=>'<p>'+esc(actions[h.action])+' · '+
        date.format(new Date(h.created_at))+(h.note?' · '+esc(h.note):'')+'</p>').join('')+'</details>':'')+'</form>';
  }
  function show() {
    const visible=rows.filter((row)=>(!kind || row.kind===kind) && (!filter || filter==='reports' && row.reports.length || row.status===filter));
    const item=visible.find((row)=>row.id===selected) ?? visible[0];
    selected=item?.id ?? '';
    const card=(row)=>button(itemLabel(row)+' · '+statuses[row.status]+(row.reports.length?' · '+row.reports.length+' báo cáo':''),
      'select','secondary','data-id="'+row.id+'" aria-pressed="'+(row.id===selected)+'"');
    root.innerHTML='<div class="moderation-columns"><aside class="panel"><div class="admin-card-head"><h2>Kiểm duyệt</h2>'+
      button('Tải lại','reload','subtle')+'</div><div class="resource-fields"><label>Trang<select id="mod-kind">'+option('','Tất cả',kind)+
      Object.entries(views).map(([key,label])=>option(key,label,kind)).join('')+'</select></label>'+
      '<label>Trạng thái<select id="mod-status">'+option('','Tất cả',filter)+option('reports','Có báo cáo chưa xử lý',filter)+
      Object.entries(statuses).map(([key,label])=>option(key,label,filter)).join('')+'</select></label></div>'+
      '<div class="resource-list">'+(visible.map(card).join('')||'<p>Không có nội dung phù hợp.</p>')+'</div></aside>'+
      (item?editor(item):'<section class="panel"><h2>Chọn nội dung để xem chi tiết</h2></section>')+'</div>';
  }
  async function load() {
    const version=generation;
    const data=await pororoApi.rpc('pororo_admin_board');
    if (version===generation) {rows=data;show();}
  }
  async function run(task) {
    if (busy) return;
    const version=generation;
    busy=true;root.inert=true;session.notify('');
    try { await task(); }
    catch(e) { if(version===generation) session.notify(error(e),'error'); }
    finally { if(version===generation) {root.inert=false;busy=false;} }
  }
  root.addEventListener('change',(event)=>{
    if (event.target.id==='mod-kind') {kind=event.target.value;show();}
    if (event.target.id==='mod-status') {filter=event.target.value;show();}
  });
  root.addEventListener('submit',(event)=>event.preventDefault());
  root.addEventListener('click',async (event)=>{
    const target=event.target.closest('[data-action]');
    if(!target || busy)return;
    const action=target.dataset.action;
    if(action==='reload') {await run(load);return;}
    if(action==='select') {selected=target.dataset.id;show();return;}
    const item=rows.find((row)=>row.id===selected);
    if(!item || !Object.hasOwn(actions,action)) return;
    const fields=new FormData(target.form);
    const note=String(fields.get('note')||'').trim();
    if (['hide','reject'].includes(action) && !note) {session.notify('Nhập lý do để người đăng xem được quyết định.','error');return;}
    if (!await session.confirm(actions[action],itemLabel(item),actions[action])) return;
    const options={note,category:fields.get('category')||'',pinned:fields.has('pinned'),answered:fields.has('answered')};
    if (fields.has('title')) for(const name of ['title','title_en','body','body_en','price']) options[name]=fields.get(name);
    await run(async ()=>{
      const version=generation;
      await pororoApi.rpc('pororo_moderate_board',{item_id:item.id,expected_revision:item.revision,change_kind:action,options});
      if(version!==generation)return;
      pororoApi.announceBoard();
      await load();
      if(version===generation)session.notify(actions[action]+' thành công.','success');
    });
  });
  return {
    open(role,notify,confirm,target={}) {
      session={role,notify,confirm};
      if (target.filter) {filter=target.filter;kind='';selected=target.item || '';}
      run(load);
    },
    reset(){generation++;rows=[];selected='';filter='pending';kind='';busy=false;root.inert=false;root.replaceChildren();}
  };
})();
