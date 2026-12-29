(() => {
  const byId = (id) => document.getElementById(id);
  const workspace = byId('workspace');
  const account = byId('account-view');
  const signin = byId('signin');
  const reset = byId('set-password');
  const status = byId('admin-status');
  const roleNames = {admin:'Quản trị viên', editor:'Biên tập viên', moderator:'Kiểm duyệt viên', member:'Thành viên'};
  const iconNames = {home:'Trang chủ', book:'Sách', cart:'Giỏ hàng', chat:'Trò chuyện', quiz:'Thi thử', play:'Khóa học', people:'Cộng đồng', spark:'Trợ lý'};
  const marks = {home:'⌂', book:'▤', cart:'▣', chat:'▰', quiz:'✓', play:'▷', people:'♧', spark:'✦'};
  const eventNames = {draft:'Lưu nháp', publish:'Xuất bản', restore:'Khôi phục thành bản nháp'};
  const accountOnly = location.pathname.replace(/\/$/, '') === '/dang-nhap';
  const accountText = (message) => accountOnly ? siteLanguage.text(message) : message;
  const authSuffix = '@accounts.studyhub-pororo.vercel.app';
  const displayName = (identifier) => identifier?.endsWith(authSuffix) ? identifier.slice(0,-authSuffix.length) : identifier;
  const escape = (value) => String(value ?? '').replace(/[&<>"']/g,(letter)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[letter]);
  const formatDate = new Intl.DateTimeFormat('vi-VN',{dateStyle:'short',timeStyle:'short'});
  const identical = (a,b) => JSON.stringify(a.map(({id,label,icon,visible,audience})=>[id,label,icon,visible,audience]))
    === JSON.stringify(b.map(({id,label,icon,visible,audience})=>[id,label,icon,visible,audience]));
  let client;
  let user;
  let role;
  let config;
  let draft = [];
  let menuBusy = false;
  let draggedId;
  let currentScreen = ['Tài khoản StudyHub Pororo', 'Đang kiểm tra phiên đăng nhập…'];
  let currentNotice = '';

  function notice(message, type = 'info') {
    currentNotice = message;
    status.textContent = accountText(message);
    status.dataset.type = type;
    status.hidden = !message;
  }

  function errorMessage(error) {
    const messages = {
      PORORO_FORBIDDEN:'Tài khoản này không có quyền thực hiện thao tác.',
      PORORO_STALE_REVISION:'Có người vừa cập nhật menu. Dữ liệu đang chỉnh của bạn vẫn ở đây. Hãy tải bản trên máy chủ trước khi lưu lại.',
      PORORO_UNCONFIRMED_USER:'Tài khoản này chưa được kích hoạt trên hệ thống.',
      PORORO_INVALID_ROLE:'Không thể đổi vai trò cho tài khoản được chọn.',
      PORORO_INVALID_MENU:'Menu cần đủ tám mục với tên, biểu tượng và đối tượng hợp lệ.'
    };
    return messages[error?.message] || 'Chưa thực hiện được thao tác. Hãy thử lại.';
  }

  function accountScreen(title, description, options = {}) {
    currentScreen = [title, description, options];
    account.hidden = false;
    workspace.hidden = true;
    byId('account-title').textContent = accountText(title);
    byId('account-copy').textContent = options.profile
      ? displayName(user.email)+' · '+accountText(roleNames[role] || roleNames.member)
      : accountText(description);
    signin.hidden = !options.login;
    reset.hidden = !options.password;
    byId('change-password').hidden = !options.changePassword;
    byId('admin-entry').hidden = !options.admin;
    byId('home-entry').hidden = !options.home;
    byId('logout').hidden = !user;
  }

  if (accountOnly) {
    const switcher = byId('account-language');
    switcher.hidden = false;
    document.title = accountText('Tài khoản StudyHub Pororo');
    siteLanguage.update();
    accountScreen(...currentScreen);
    switcher.addEventListener('click', (event) => {
      if (!siteLanguage.set(event.target.closest('[data-language]')?.dataset.language)) return;
      siteLanguage.update();
      document.title = accountText('Tài khoản StudyHub Pororo');
      accountScreen(...currentScreen);
      notice(currentNotice, status.dataset.type);
    });
  }

  async function openSession(session) {
    user = session?.user || null;
    if (!user) {
      accountScreen('Đăng nhập StudyHub Pororo','Dùng tên đăng nhập và mật khẩu đã được cấp.',{login:true});
      return;
    }
    role = await pororoApi.rpc('pororo_account');
    const canEdit = role === 'admin' || role === 'editor';
    if (accountOnly) {
      accountScreen('Tài khoản StudyHub Pororo','',{profile:true,admin:canEdit||role==='moderator',home:true,changePassword:true});
    } else if (!canEdit && role!=='moderator') {
      const message='Tài khoản thành viên không có quyền mở khu vực quản trị.';
      accountScreen('Bạn không có quyền quản trị',message,{home:true});
    } else {
      account.hidden = true;
      workspace.hidden = false;
      byId('logout').hidden = false;
      byId('role-caption').textContent = roleNames[role]+' · '+displayName(user.email);
      document.querySelector('[data-section="members"]').hidden = role !== 'admin';
      document.querySelector('[data-section="board"]').hidden = !['admin','moderator'].includes(role);
      for (const name of ['menu','catalog','featured','course','question','exam','assistant']) {
        document.querySelector('[data-section="'+name+'"]').hidden = !canEdit;
      }
      byId('publish-menu').hidden = role !== 'admin';
      showSection(canEdit?'menu':'board');
      if (canEdit) await loadMenu();
    }
  }

  function showSection(section) {
    document.querySelectorAll('[data-section]').forEach((button)=>{
      const active = button.dataset.section === section;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', active);
    });
    byId('menu-section').hidden = section !== 'menu';
    byId('members-section').hidden = section !== 'members';
    byId('catalog-section').hidden = section !== 'catalog';
    byId('featured-section').hidden = section !== 'featured';
    if (section === 'catalog' || section === 'featured') pororoCatalogAdmin.open(role, notice, confirm);
    const learning = ['course','question','exam','assistant'].includes(section);
    byId('learning-section').hidden = !learning;
    byId('board-section').hidden = section !== 'board';
    if (learning) pororoLearningAdmin.open(section,role,notice,confirm);
    if (section==='board') pororoBoardAdmin.open(role,notice,confirm);
  }

  async function loadMenu() {
    setConfig(await pororoApi.rpc('pororo_admin_menu'));
  }

  function setConfig(next) {
    config = next;
    draft = structuredClone(config.draft);
    byId('revision-label').textContent = 'Phiên bản '+config.revision+' · Xuất bản '+formatDate.format(new Date(config.published_at));
    renderRows();
    renderPreview();
    renderHistory();
    updateMenuActions();
  }

  function renderRows() {
    byId('menu-rows').innerHTML = draft.map((item,index)=>`
      <div class="menu-row" data-item="${item.id}">
        <div class="menu-move"><span class="drag-handle" draggable="true" data-drag="${item.id}" aria-hidden="true">⠿</span>
          <button type="button" class="secondary" data-move="-1" aria-label="Đưa ${escape(item.label)} lên" ${index===0?'disabled':''}>↑</button>
          <button type="button" class="secondary" data-move="1" aria-label="Đưa ${escape(item.label)} xuống" ${index===draft.length-1?'disabled':''}>↓</button>
        </div>
        <label>Tên hiển thị<input name="label" value="${escape(item.label)}" maxlength="40" required></label>
        <label>Biểu tượng<select name="icon">${Object.entries(iconNames).map(([key,label])=>`<option value="${key}" ${item.icon===key?'selected':''}>${label}</option>`).join('')}</select></label>
        <label>Đối tượng<select name="audience"><option value="all" ${item.audience==='all'?'selected':''}>Mọi người</option><option value="members" ${item.audience==='members'?'selected':''}>Đã đăng nhập</option></select></label>
        <label class="menu-visible"><input type="checkbox" name="visible" ${item.visible?'checked':''}> Hiện</label>
      </div>`).join('');
  }

  function renderPreview() {
    const audience = byId('preview-audience').value;
    const entries = draft.filter((item)=>item.visible && (item.audience==='all' || audience==='members'));
    byId('menu-preview').innerHTML = entries.length
      ? entries.map((item)=>`<li><span aria-hidden="true">${marks[item.icon]}</span>${escape(item.label || 'Mục chưa đặt tên')}</li>`).join('')
      : '<li class="admin-muted">Đối tượng này không thấy mục nào trong menu.</li>';
  }

  function renderHistory() {
    byId('menu-history').innerHTML = config.history.length
      ? config.history.map((row)=>`<div><p><strong>${eventNames[row.kind]} · v${escape(row.revision)}</strong><small>${formatDate.format(new Date(row.created_at))} · ${escape(displayName(row.actor) || 'Tài khoản cũ')}</small></p><button type="button" class="secondary" data-restore="${row.id}">Khôi phục</button></div>`).join('')
      : '<p class="admin-muted">Chưa có lần chỉnh sửa nào.</p>';
  }

  function updateMenuActions() {
    if (!config) return;
    const changed = !identical(draft, config.draft);
    byId('save-draft').disabled = menuBusy || !changed;
    byId('publish-menu').disabled = menuBusy || changed || identical(config.draft, config.published);
    byId('reload-menu').disabled = menuBusy;
    byId('menu-rows').inert = menuBusy;
    byId('menu-history').inert = menuBusy;
  }

  function reorder(id, index) {
    if (menuBusy || index < 0 || index >= draft.length) return;
    const from = draft.findIndex((entry)=>entry.id===id);
    if (from===-1 || from===index) return;
    draft.splice(index,0,draft.splice(from,1)[0]);
    renderRows();
    renderPreview();
    updateMenuActions();
  }

  async function menuChange(kind, extra = {}) {
    if (menuBusy || !config) return;
    menuBusy = true;
    updateMenuActions();
    notice('');
    try {
      setConfig(await pororoApi.rpc('pororo_save_menu',{expected_revision:config.revision,change_kind:kind,...extra}));
      if (kind === 'publish') pororoApi.announceMenu();
      notice(kind==='publish'?'Đã xuất bản menu lên website.':kind==='restore'?'Đã khôi phục thành bản nháp.':'Đã lưu bản nháp.','success');
    } catch (error) { notice(errorMessage(error),'error'); }
    finally { menuBusy=false; updateMenuActions(); }
  }

  function confirm(title, description, buttonLabel) {
    const dialog = byId('admin-confirm');
    dialog.returnValue = '';
    byId('confirm-title').textContent = title;
    byId('confirm-copy').textContent = description;
    byId('confirm-action').textContent = buttonLabel;
    dialog.showModal();
    return new Promise((resolve)=>dialog.addEventListener('close',()=>resolve(dialog.returnValue==='confirm'),{once:true}));
  }

  async function loadMembers() {
    const lookup = new FormData(byId('member-search')).get('query').trim();
    const target = byId('members-list');
    target.textContent = 'Đang tải danh sách…';
    try {
      const members = await pororoApi.rpc('pororo_members',{lookup});
      target.innerHTML = members.length ? members.map((member)=>`
        <form class="member-row" data-user="${escape(member.user_id)}">
          <span>${escape(displayName(member.email) || member.user_id)}${member.user_id===user.id?' · Bạn':''}</span>
          <label>Vai trò<select name="role" data-current="${escape(member.role)}" ${member.user_id===user.id?'disabled':''}>${Object.entries(roleNames).map(([key,label])=>`<option value="${key}" ${member.role===key?'selected':''}>${label}</option>`).join('')}</select></label>
          <button class="secondary" disabled>Lưu quyền</button>
        </form>`).join('') : '<p class="admin-muted">Không tìm thấy tài khoản.</p>';
    } catch (error) {
      target.textContent = '';
      notice(errorMessage(error),'error');
    }
  }

  async function authAction(form, handler) {
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    notice('');
    try { await handler(new FormData(form)); }
    catch (error) { notice(errorMessage(error),'error'); }
    finally { button.disabled = false; }
  }

  signin.addEventListener('submit',(event)=>{
    event.preventDefault();
    authAction(signin,async (input)=>{
      const username = input.get('username').trim().toLowerCase();
      if (!/^[a-z0-9][a-z0-9._-]{2,31}$/.test(username)) return notice('Tên đăng nhập cần từ 3 đến 32 ký tự, gồm chữ không dấu, số, dấu chấm, gạch dưới hoặc gạch ngang.','error');
      const {data,error} = await client.auth.signInWithPassword({email:username+authSuffix,password:input.get('password')});
      if (error) return notice('Không đăng nhập được. Hãy kiểm tra tên đăng nhập và mật khẩu.','error');
      signin.reset();
      await openSession(data.session);
    });
  });
  reset.addEventListener('submit',(event)=>{
    event.preventDefault();
    authAction(reset,async (input)=>{
      if (input.get('password') !== input.get('confirm')) return notice('Hai ô mật khẩu chưa trùng nhau.','error');
      const {error} = await client.auth.updateUser({password:input.get('password')});
      if (error) return notice('Không đổi được mật khẩu. Nếu phiên đăng nhập đã lâu, hãy đăng xuất rồi đăng nhập lại.','error');
      reset.reset();
      notice('Đã đặt mật khẩu.','success');
      const {data} = await client.auth.getSession();
      await openSession(data.session);
    });
  });
  byId('change-password').addEventListener('click',()=>{
    notice('');
    accountScreen('Đổi mật khẩu','Chọn mật khẩu từ 12 ký tự trở lên để đăng nhập lần sau.',{password:true});
  });
  byId('logout').addEventListener('click',async ()=>{
    const {error} = await client.auth.signOut();
    if (error) { notice('Chưa đăng xuất được. Hãy thử lại.','error'); return; }
    config = null;
    draft = [];
    pororoCatalogAdmin.reset();
    pororoLearningAdmin.reset();
    pororoBoardAdmin.reset();
    byId('members-list').replaceChildren();
    byId('menu-rows').replaceChildren();
    byId('menu-preview').replaceChildren();
    byId('menu-history').replaceChildren();
    notice('');
    await openSession(null);
  });

  byId('menu-form').addEventListener('submit',(event)=>{
    event.preventDefault();
    const items = draft.map((item)=>({...item,label:item.label.trim()}));
    if (items.some((item)=>!item.label)) return notice('Điền tên cho tất cả các mục.','error');
    menuChange('draft',{items});
  });
  byId('menu-rows').addEventListener('input',(event)=>{
    const field = event.target;
    const item = draft.find((entry)=>entry.id===field.closest('[data-item]')?.dataset.item);
    if (!item || !['label','icon','audience','visible'].includes(field.name)) return;
    item[field.name] = field.type==='checkbox' ? field.checked : field.value;
    renderPreview();
    updateMenuActions();
  });
  byId('menu-rows').addEventListener('click',(event)=>{
    const button = event.target.closest('[data-move]');
    if (!button) return;
    const id = button.closest('[data-item]').dataset.item;
    reorder(id,draft.findIndex((item)=>item.id===id)+Number(button.dataset.move));
    const row = [...byId('menu-rows').children].find((entry)=>entry.dataset.item===id);
    const next = row?.querySelector(`[data-move="${button.dataset.move}"]:not(:disabled)`) || row?.querySelector('[data-move]:not(:disabled)');
    next?.focus({preventScroll:true});
  });
  const menuRows = byId('menu-rows');
  menuRows.addEventListener('dragstart',(event)=>{
    draggedId = event.target.closest('[data-drag]')?.dataset.drag;
    if (draggedId) event.dataTransfer.setData('text/plain',draggedId);
  });
  menuRows.addEventListener('dragover',(event)=>{ if (draggedId && event.target.closest('[data-item]')) event.preventDefault(); });
  menuRows.addEventListener('drop',(event)=>{
    const to = event.target.closest('[data-item]')?.dataset.item;
    if (!draggedId || !to) return;
    event.preventDefault();
    reorder(draggedId,draft.findIndex((item)=>item.id===to));
    draggedId = undefined;
  });
  menuRows.addEventListener('dragend',()=>{ draggedId=undefined; });
  byId('preview-audience').addEventListener('change',renderPreview);
  byId('reload-menu').addEventListener('click',async ()=>{
    if (!identical(draft,config.draft) && !await confirm('Tải bản trên máy chủ','Các thay đổi chưa lưu trong biểu mẫu sẽ bị bỏ.','Tải lại')) return;
    try { await loadMenu(); notice('Đã tải bản mới nhất.','success'); }
    catch (error) { notice(errorMessage(error),'error'); }
  });
  byId('publish-menu').addEventListener('click',async ()=>{
    if (await confirm('Xuất bản menu','Bản nháp sẽ trở thành menu hiển thị cho người học.','Xuất bản')) await menuChange('publish');
  });
  byId('menu-history').addEventListener('click',async (event)=>{
    const button = event.target.closest('[data-restore]');
    if (button && await confirm('Khôi phục phiên bản','Phiên bản được chọn sẽ thay bản nháp hiện tại. Người học sẽ thấy phiên bản này khi bạn xuất bản.','Khôi phục')) {
      await menuChange('restore',{restore_event:Number(button.dataset.restore)});
    }
  });
  document.querySelectorAll('[data-section]').forEach((button)=>button.addEventListener('click',()=>{
    showSection(button.dataset.section);
    if (button.dataset.section==='members' && role==='admin') loadMembers();
  }));
  byId('member-search').addEventListener('submit',(event)=>{event.preventDefault();loadMembers();});
  byId('members-list').addEventListener('change',(event)=>{
    if (event.target.name==='role') event.target.form.querySelector('button').disabled=event.target.value===event.target.dataset.current;
  });
  byId('members-list').addEventListener('submit',async (event)=>{
    event.preventDefault();
    const form = event.target;
    const nextRole = form.elements.role.value;
    if (!await confirm('Đổi vai trò','Cấp vai trò '+roleNames[nextRole]+' cho '+form.querySelector('span').textContent+'?','Lưu quyền')) return;
    try {
      await pororoApi.rpc('pororo_set_role',{target_user:form.dataset.user,next_role:nextRole});
      await loadMembers();
      notice('Đã lưu vai trò.','success');
    } catch (error) { notice(errorMessage(error),'error'); }
  });

  async function initialize() {
    try {
      client = await pororoApi.client();
      const {data,error} = await client.auth.getSession();
      if (error) throw error;
      await openSession(data?.session);
    } catch (error) {
      accountScreen('Chưa kết nối được hệ thống','Tải lại trang để thử kết nối.',{home:true});
      notice(errorMessage(error),'error');
    }
  }
  initialize();
})();
