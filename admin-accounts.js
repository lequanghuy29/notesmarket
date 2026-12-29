const pororoAccountAdmin = (() => {
  const byId = (id) => document.getElementById(id);
  const {esc,option,date} = contentUI;
  const create = byId('member-create');
  const search = byId('member-search');
  const list = byId('members-list');
  const section = byId('members-section');
  const credentials = byId('member-credentials');
  const events = {create:'Tạo tài khoản',reset:'Đặt lại mật khẩu',lock:'Khóa tài khoản',unlock:'Mở khóa tài khoản',change_password:'Đổi mật khẩu'};
  const errors = {
    PORORO_INVALID_ACCOUNT:'Tên đăng nhập cần từ 3 đến 32 ký tự, gồm chữ không dấu, số, dấu chấm, gạch dưới hoặc gạch ngang.',
    PORORO_USERNAME_EXISTS:'Tên đăng nhập đã được sử dụng.',
    PORORO_PROTECTED_ACCOUNT:'Mục này được bảo vệ. Quản trị viên đổi mật khẩu tại trang tài khoản.',
    PORORO_TARGET_LOCKED:'Mở khóa tài khoản trước khi cấp mật khẩu tạm mới.',
    PORORO_ROLE_ASSIGNMENT:'Chưa cấp được vai trò. Hãy thử tạo lại.',
    PORORO_ACCOUNT_CHANGED:'Trạng thái tài khoản đã thay đổi. Hãy tải lại danh sách.',
    PORORO_ACCOUNTS_UNAVAILABLE:'Chưa kết nối được dịch vụ tài khoản. Hãy thử lại.'
  };
  let context, busy=false, generation=0;
  let accounts = [];
  let credential;

  function render(data) {
    accounts=data;
    list.innerHTML=accounts.map((user)=>{
      const protect=user.mine || user.role==='admin';
      const label=user.locked?'Đã khóa':user.temporary?'Chờ đổi mật khẩu':user.confirmed?'Đang hoạt động':'Chờ kích hoạt';
      return '<article class="account-record"><form class="member-row" data-id="'+esc(user.id)+'">'+
        '<span><strong>'+esc(user.username)+(user.mine?' · Bạn':'')+'</strong><small>'+label+'</small></span>'+
        '<label>Vai trò<select name="role" data-initial="'+esc(user.role)+'" '+(user.mine || !user.confirmed?'disabled':'')+'>'+
        Object.entries(context.roleNames).map(([key,label])=>option(key,label,user.role)).join('')+'</select></label>'+
        '<button type="submit" class="secondary" disabled>Lưu quyền</button>'+
        (protect?'':'<button type="button" class="secondary" data-account-action="reset" '+(user.locked?'disabled':'')+'>Đặt lại mật khẩu</button>'+
          '<button type="button" class="secondary" data-account-action="'+(user.locked?'unlock':'lock')+'">'+(user.locked?'Mở khóa':'Khóa')+'</button>')+
        '</form>'+(user.history.length?'<details><summary>Lịch sử tài khoản</summary>'+user.history.map((event)=>
          '<p>'+esc(events[event.action])+' · '+date.format(new Date(event.created_at))+(event.username?' · '+esc(event.username):'')+'</p>').join('')+'</details>':'')+'</article>';
    }).join('') || '<p class="admin-muted">Không tìm thấy tài khoản.</p>';
  }

  async function load() {
    const version=generation;
    const lookup=String(new FormData(search).get('query')||'').trim();
    const rows=await pororoApi.rpc('pororo_manage_accounts',{lookup});
    if (version===generation)render(rows);
  }

  async function run(task) {
    if (busy || !context) return;
    const version=generation;
    busy=true;section.inert=true;
    context.notice('');
    try { await task(version); }
    catch(error) { if (version===generation)context.notice(errors[error.message]||contentUI.error(error),'error'); }
    finally { if (version===generation) {busy=false;section.inert=false;} }
  }

  function showPassword(result) {
    credential={username:result.username,password:result.temporaryPassword};
    byId('credentials-username').textContent=credential.username;
    byId('credentials-secret').textContent=credential.password;
    byId('credentials-feedback').textContent='';
    credentials.showModal();
  }
  function clearPassword() {
    credential=undefined;
    byId('credentials-secret').textContent='';
    byId('credentials-username').textContent='';
    byId('credentials-feedback').textContent='';
  }
  credentials.addEventListener('close',clearPassword);
  byId('copy-member-credentials').addEventListener('click',async ()=>{
    if(!credential)return;
    try {
      await navigator.clipboard.writeText('Tên đăng nhập: '+credential.username+'\nMật khẩu tạm: '+credential.password);
      byId('credentials-feedback').textContent='Đã sao chép thông tin đăng nhập.';
    } catch {
      byId('credentials-feedback').textContent='Hãy chọn và sao chép thông tin trên màn hình.';
    }
  });

  create.addEventListener('submit',async (event)=>{
    event.preventDefault();
    if (busy || !context)return;
    const fields=new FormData(create);
    const username=String(fields.get('username')||'').trim().toLowerCase();
    const role=fields.get('role');
    if (!/^[a-z0-9][a-z0-9._-]{2,31}$/.test(username)) {context.notice(errors.PORORO_INVALID_ACCOUNT,'error');return;}
    if (!await context.confirm('Tạo tài khoản',username+' · '+context.roleNames[role],'Tạo tài khoản'))return;
    await run(async (version)=>{
      const response=await pororoApi.manageAccount('create',{username,role});
      if (version!==generation)return;
      create.reset();
      byId('member-create-panel').open=false;
      search.elements.query.value=username;
      if(response.temporaryPassword)showPassword(response);
      const message=response.roleAssigned===false?'Đã cấp tài khoản thành viên. Hãy kiểm tra và cập nhật vai trò.'
        : response.audited===false?'Đã tạo tài khoản. Nhật ký thao tác chưa lưu được.':'Đã tạo tài khoản.';
      context.notice(message,'success');
      await load().catch(()=>context.notice('Đã tạo tài khoản. Hãy tìm lại để tải danh sách mới.'));
    });
  });
  search.addEventListener('submit',(event)=>{event.preventDefault();run(load);});
  list.addEventListener('change',(event)=>{
    const field=event.target;
    if (field.name==='role')field.form.querySelector('[type="submit"]').disabled=field.value===field.dataset.initial;
  });
  list.addEventListener('submit',async (event)=>{
    event.preventDefault();
    if(busy || !context)return;
    const form=event.target;
    const role=form.elements.role.value;
    const account=accounts.find((entry)=>entry.id===form.dataset.id);
    if(!account || account.mine || role===account.role)return;
    if (!await context.confirm('Đổi vai trò',account.username+' · '+context.roleNames[role],'Lưu quyền'))return;
    await run(async (version)=>{
      await pororoApi.rpc('pororo_set_role',{target_user:account.id,next_role:role});
      if(version!==generation)return;
      await load();
      if(version===generation)context.notice('Đã lưu vai trò.','success');
    });
  });
  list.addEventListener('click',async (event)=>{
    const control=event.target.closest('[data-account-action]');
    if (!control || !context || busy)return;
    const action=control.dataset.accountAction;
    const account=accounts.find((entry)=>entry.id===control.form.dataset.id);
    if (!account || account.mine || account.role==='admin')return;
    const question=action==='reset'?'Cấp mật khẩu tạm mới cho '+account.username+'?'
      : action==='lock'?'Chặn truy cập của '+account.username+'?':'Cho phép '+account.username+' đăng nhập lại?';
    if (!await context.confirm(events[action],question,events[action]))return;
    await run(async (version)=>{
      const response=await pororoApi.manageAccount(action,{target:account.id});
      if (version!==generation)return;
      if(response.temporaryPassword)showPassword(response);
      const status=events[action]+' thành công.';
      context.notice(response.audited===false?status+' Nhật ký thao tác chưa lưu được.':status,'success');
      await load().catch(()=>context.notice(status+' Hãy tải lại danh sách.'));
    });
  });

  return {
    open(roleNames,notice,confirm) {
      context={roleNames,notice,confirm};
      run(load);
    },
    reset() {
      generation++;context=undefined;busy=false;accounts=[];section.inert=false;
      list.replaceChildren();create.reset();search.reset();
      if(credentials.open)credentials.close();
      clearPassword();
    }
  };
})();

const pororoOverview = (() => {
  const root=document.getElementById('overview-section');
  const names={catalog:'Kho tài liệu',course:'Khóa học',question:'Ngân hàng câu hỏi',exam:'Đề thi thử',assistant:'Hỏi AI',menu:'Cài đặt menu'};
  const labels={qa:'Hỏi đáp',community:'Cộng đồng',market:'Mua bán'};
  const {esc,date}=contentUI;
  let openSection;
  let version=0;
  function action(name,label,count,filter='') {
    return '<button type="button" class="secondary" data-queue-section="'+name+'" data-filter="'+filter+'">'+
      esc(label)+(count===undefined?'':'<strong>'+esc(count)+'</strong>')+'</button>';
  }
  function show(data) {
    const moderation=data.review;
    const drafts=data.drafts;
    root.innerHTML='<header class="admin-card-head"><h2>Tổng quan công việc</h2><button id="refresh-overview" type="button" class="secondary">Làm mới</button></header><div class="overview-grid">'+
      (moderation?'<section class="panel"><h2>Cần kiểm duyệt</h2><div class="queue-list">'+
        action('board','Nội dung chờ duyệt',moderation.pending,'pending')+action('board','Báo cáo chưa xử lý',moderation.reports,'reports')+
        '</div></section>':'')+
      (drafts?'<section class="panel"><h2>Bản nháp đang làm</h2><div class="queue-list">'+
        Object.entries(names).map(([key,title])=>action(key,title,drafts[key]??0)).join('')+'</div></section>':'')+
      (moderation?'<section class="panel"><h2>Bài chờ duyệt lâu nhất</h2><div class="queue-list">'+
        (moderation.pending_items.map((item)=>'<button class="secondary" type="button" data-queue-section="board" data-filter="pending" data-item="'+esc(item.id)+'">'+
          esc(item.title)+' · '+esc(labels[item.kind])+'<small>'+date.format(new Date(item.created_at))+'</small></button>').join('') ||
          '<p class="admin-muted">Hàng chờ đang trống.</p>')+'</div></section>':'')+
      '</div>';
  }
  async function load() {
    const request=++version;
    root.setAttribute('aria-busy','true');
    try {
      const data=await pororoApi.rpc('pororo_work_queue');
      if(request===version)show(data);
    } catch {
      if(request===version)root.innerHTML='<p class="panel">Chưa tải được tổng quan. <button id="refresh-overview" class="secondary" type="button">Thử lại</button></p>';
    } finally { if(request===version)root.removeAttribute('aria-busy'); }
  }
  root.addEventListener('click',(event)=>{
    const button=event.target.closest('button');
    if(button?.id==='refresh-overview')load();
    if(button?.dataset.queueSection)openSection(button.dataset.queueSection,{filter:button.dataset.filter,item:button.dataset.item});
  });
  return {
    open(showSection) {openSection=showSection;root.textContent='Đang tải danh sách công việc…';load();},
    reset() {version++;root.replaceChildren();root.removeAttribute('aria-busy');}
  };
})();
