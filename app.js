const icons = {
  home: '<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/>',
  book: '<path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zm0 0v14"/>',
  cart: '<circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/><path d="M2 4h3l2 12h12l2-8H6"/>',
  chat: '<path d="M21 11a8 8 0 0 1-8 8H9l-5 3v-5a8 8 0 0 1-1-6 9 9 0 0 1 18 0zM8 11h1m3 0h1m3 0h1"/>',
  quiz: '<path d="m2 9 10-5 10 5-10 5zm4 2v6c4 3 8 3 12 0v-6m4-2v6"/>',
  play: '<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4z"/>',
  people: '<circle cx="9" cy="7" r="3"/><path d="M2 21v-3a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v3zm14-17a3 3 0 0 1 0 6m3 5a3 3 0 0 1 3 3v3"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  save: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  send: '<path d="m22 2-7 20-4-9-9-4zm-11 11 11-11"/>',
  spark: '<path d="M12 2c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10-6 0-10-4-10-10z"/>'
};
const icon = (name) => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">' + icons[name] + '</svg>';
const sections = [
  ['home','Trang chủ','home'], ['library','Kho tài liệu','book'], ['market','Mua bán tài liệu','cart'],
  ['qa','Hỏi đáp','chat'], ['quiz','Thi thử với AI','quiz'], ['courses','Khóa học','play'], ['community','Cộng đồng','people'], ['ai','Hỏi AI','spark']
];
const docs = [
  {id:'ielts', title:'IELTS Writing Task 2', subject:'Tiếng Anh', art:'english', price:0, desc:'Lập dàn ý, chọn ví dụ và tự kiểm tra một bài luận dạng Opinion.', body:'Mở bài: diễn đạt lại đề và nêu quan điểm. Thân bài: mỗi đoạn trình bày một luận điểm, giải thích và đưa ví dụ. Kết bài: nhắc lại quan điểm và tóm tắt hai luận điểm. Bài tập: Lập dàn ý cho đề “Schools should teach financial literacy. To what extent do you agree?”'},
  {id:'marketing', title:'Digital Marketing căn bản', subject:'Marketing', art:'marketing', price:0, desc:'Từ nghiên cứu khách hàng đến đo lường hiệu quả chiến dịch.', body:'Xác định khách hàng mục tiêu, mục tiêu chiến dịch và kênh tiếp cận. Giả sử bạn có 1.000 lượt hiển thị và 40 lượt nhấp. CTR là 40 / 1.000 × 100% = 4%. Bài tập: đề xuất hai nội dung để thử nghiệm cho cùng một đối tượng.'},
  {id:'math', title:'Chuyên đề Hàm số lớp 12', subject:'Toán học', art:'math', price:0, desc:'Ôn tập đạo hàm, cực trị và tính đơn điệu qua ví dụ ngắn.', body:'Cho f(x) = x² − 4x + 3. Ta có f′(x) = 2x − 4. Đạo hàm âm khi x < 2 và dương khi x > 2, nên hàm giảm trên (−∞; 2), tăng trên (2; +∞). Giá trị cực tiểu là f(2) = −1.'},
  {id:'listen', title:'IELTS Listening Practice', subject:'Tiếng Anh', art:'english', price:120000, desc:'Tài liệu minh họa cho mục luyện nghe và phân tích lỗi.', body:'Khi đọc câu hỏi, xác định loại từ cần điền và giới hạn số từ. Sau mỗi bài, chia lỗi theo nhóm: nghe sai âm, bỏ qua từ khóa hoặc viết sai chính tả.'},
  {id:'exam', title:'Bộ ôn thi Đại học', subject:'Kỹ năng học tập', art:'study', price:80000, desc:'Kế hoạch ôn tập và theo dõi tiến độ theo tuần.', body:'Lập bảng gồm ba cột: chuyên đề, mức độ tự tin và lịch ôn lại. Mỗi tuần chọn hai chuyên đề còn yếu và làm một đề có bấm thời gian.'},
  {id:'combo', title:'Combo Toán 12', subject:'Toán học', art:'math', price:150000, desc:'Bộ chuyên đề từ hàm số đến xác suất.', body:'Đề cương gồm đạo hàm, tích phân, tọa độ không gian và xác suất. Bài tập mẫu: tìm các khoảng đơn điệu của f(x) = x³ − 3x.'}
];
const initialQuestions = [
  {id:'q1',title:'Phân biệt hiện tại hoàn thành và hiện tại hoàn thành tiếp diễn thế nào?', answer:'Hiện tại hoàn thành thường nhấn mạnh kết quả. Hiện tại hoàn thành tiếp diễn thường nhấn mạnh quá trình đang diễn ra hoặc vừa kết thúc.'},
  {id:'q2',title:'Công thức tính diện tích hình tam giác là gì?', answer:'Diện tích bằng một nửa tích của độ dài đáy và chiều cao ứng với đáy đó.'},
  {id:'q3',title:'Luyện IELTS Speaking một mình nên bắt đầu từ đâu?', answer:'Chọn một câu hỏi Part 1, thu âm câu trả lời và nghe lại để kiểm tra độ rõ, cách nối ý và lỗi ngữ pháp. Sau đó trả lời lại cùng câu hỏi.'}
];
const quiz = [
  {prompt:'Đạo hàm của f(x) = x² − 4x + 3 là gì?',options:['2x − 4','x − 4','2x + 3'],correct:0,why:'Đạo hàm của x² là 2x, của −4x là −4 và của hằng số là 0.'},
  {prompt:'Nếu đáy tam giác dài 8 cm và chiều cao 5 cm, diện tích là bao nhiêu?',options:['40 cm²','20 cm²','13 cm²'],correct:1,why:'S = 8 × 5 ÷ 2 = 20 cm².'},
  {prompt:'Khi bài IELTS Writing yêu cầu nêu quan điểm, đoạn mở bài cần làm gì?',options:['Liệt kê toàn bộ ví dụ','Chỉ chép lại đề','Giới thiệu chủ đề và nêu quan điểm'],correct:2,why:'Mở bài có thể diễn đạt lại đề và trình bày quan điểm rõ ràng để định hướng bài viết.'}
];
const prompts = [
  ['Giải đáp thắc mắc','spark','Chọn một câu hỏi có lời giải mẫu trong mục Hỏi đáp.'],
  ['Gợi ý tài liệu học','book','Bạn có thể bắt đầu với IELTS Writing Task 2, Digital Marketing căn bản hoặc Chuyên đề Hàm số lớp 12.'],
  ['Luyện với đề mẫu','quiz','Đề mẫu gồm 3 câu về Toán và IELTS Writing.'],
  ['Tóm tắt kiến thức','save','Để tóm tắt một bài, ghi lại khái niệm chính, một ví dụ, rồi tự trả lời một câu hỏi kiểm tra.']
];
const $ = (id) => document.getElementById(id);
const read = (key) => {try {const value=JSON.parse(localStorage.getItem(key)); return Array.isArray(value) ? value : [];} catch {return [];}};
const write = (key,value) => {try {localStorage.setItem(key,JSON.stringify(value)); return true;} catch {return false;}};
const saved = new Set(read('nm-saved'));
const questions = [...read('nm-questions'),...initialQuestions];
const esc = (value) => String(value).replace(/[&<>"']/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normalize = (value) => value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/đ/g,'d');
const t = siteLanguage.text;
const money = (value) => {
  const english = siteLanguage.get()==='en';
  return new Intl.NumberFormat(english?'en-GB':'vi-VN',{
    style:'currency',currency:'VND',currencyDisplay:english?'code':'symbol'
  }).format(value);
};
const sampleDocument = (doc) => docs.includes(doc) || librarySamples.includes(doc) || marketSamples.includes(doc);
const documentTitle = (doc) => doc.board ? boardText(doc.board.content,'title') : doc.content ? doc.content[siteLanguage.get()].title : sampleDocument(doc) ? t(doc.title) : doc.title;
const documentBody = (doc) => doc.board ? boardText(doc.board.content,'body') : doc.content ? doc.content[siteLanguage.get()].body : sampleDocument(doc) ? t(doc.body) : doc.body;
const documentDescription = (doc) => {
  if (doc.board) return documentBody(doc);
  if (doc.content) return doc.content[siteLanguage.get()].description;
  if (librarySamples.includes(doc)) return t('Bản đọc mẫu · {subject}',{subject:t(doc.subject)});
  if (marketSamples.includes(doc)) return t('Tài liệu mẫu · {subject}',{subject:t(doc.subject)});
  return t(doc.desc);
};
const questionTitle = (question) => initialQuestions.includes(question) ? t(question.title) : question.title;
const image = (name) => '/assets/' + name + '.webp';
let filter = 'Tất cả';
let quizIndex = 0;
let answers = [];
let toastTimer;
let lastTrigger;
let renderedAddress;
let pageAnimation;
const warmedArt = new Set();
const localPages = new Set([...Object.values(paths), ieltsCoursePath]);

function card(doc) {
  return '<article class="card"><button class="card-main" data-doc="'+doc.id+'"><img src="'+image(doc.art)+'" alt="" loading="lazy"><div class="card-copy"><span class="tag">'+esc(t(doc.subject))+'</span><h3>'+esc(documentTitle(doc))+'</h3><p>'+(doc.price ? money(doc.price)+' · '+t('Giá mẫu') : t('Miễn phí'))+'</p></div></button><button class="bookmark" data-save="'+doc.id+'" aria-label="'+esc(t('Lưu {title}',{title:documentTitle(doc)}))+'" aria-pressed="'+saved.has(doc.id)+'">'+icon('save')+'</button></article>';
}
const cards = (items) => items.length ? '<div class="cards">'+items.map(card).join('')+'</div>' : '<p class="empty">'+t('Chưa có tài liệu phù hợp.')+'</p>';
function questionList(items) {
  return '<ul class="questions">'+items.map(q=>'<li><button class="question" data-question="'+esc(q.id)+'"><span class="avatar" aria-hidden="true">?</span>'+esc(questionTitle(q))+'</button></li>').join('')+'</ul>';
}
function heading(title, symbol, route) {
  return '<div class="panel-heading"><h2>'+icon(symbol)+t(title)+'</h2>'+(route?'<a class="text-link" href="#'+route+'">'+t('Xem tất cả →')+'</a>':'')+'</div>';
}
function libraryPanel() {
  const featured = publicCatalog
    ? publicCatalog.featured.map((id)=>publicCatalog.resources.find((item)=>item.id===id)).filter(Boolean)
    : docs.filter((item)=>!item.price);
  const options=[...new Set(['Tất cả','Tiếng Anh','Marketing','Toán học','Kỹ năng học tập',...featured.map((item)=>item.subject)])];
  if (!options.includes(filter)) filter = 'Tất cả';
  const items = featured.filter(d => filter === 'Tất cả' || d.subject === filter);
  return '<div class="filters" aria-label="'+t('Lọc môn học')+'">'+options.map(o=>'<button class="filter '+(filter===o?'active':'')+'" data-filter="'+esc(o)+'" aria-pressed="'+(filter===o)+'">'+esc(t(o))+'</button>').join('')+'</div>'+cards(items);
}
function home() {
  const stats=[[docs.length,'Tài liệu mẫu','book'],[questions.length,'Câu hỏi','chat'],[quiz.length,'Câu thi thử','quiz'],[3,'Chủ đề khóa học','play']];
  const marketItems = publicBoard?boardListings().slice(0,3):docs.filter(d=>d.price);
  const market = marketItems.map(d=>'<button class="market-row" data-doc="'+d.id+'"><img src="'+image(d.art)+'" alt=""><span>'+esc(documentTitle(d))+'</span><strong>'+money(d.price)+'</strong></button>').join('');
  const quickQuestions = publicBoard?'<ul class="questions">'+boardPosts(false).slice(0,3).map((post)=>'<li><button class="question" data-post="'+post.id+'">'+
    '<span class="avatar" aria-hidden="true">?</span>'+esc(postTitle(post))+'</button></li>').join('')+'</ul>':questionList(questions.slice(0,3));
  return '<section class="hero"><img class="hero-art" src="'+image(pageBanners.home)+'" fetchpriority="high" alt="'+t('Robot StudyHub Pororo đọc sách')+'"><div class="hero-copy"><h1>'+t('Học thông minh hơn,')+'<br>'+t('tiến xa cùng')+' <em>StudyHub Pororo.</em></h1><p>'+t('Tìm tài liệu, luyện đề và trao đổi cùng cộng đồng học tập.')+'</p><div class="actions"><a class="primary" href="#library">'+t('Khám phá tài liệu →')+'</a><button class="secondary" data-open="about">'+t('Tìm hiểu thêm')+'</button></div></div></section>'+
    '<div class="stats">'+stats.map(([n,label,symbol])=>'<div class="stat"><span class="bubble">'+icon(symbol)+'</span><div><strong>'+n+'</strong><small>'+t(label)+'</small></div></div>').join('')+'</div>'+
    '<div class="dashboard"><div class="panels"><section class="panel">'+heading('Kho tài liệu','book','library')+'<div id="library-panel">'+libraryPanel()+'</div></section>'+
    '<div class="pair"><section class="panel">'+heading('Hỏi đáp nhanh','chat','qa')+quickQuestions+
    (publicBoard?'<a class="subtle" href="'+paths.qa+'">'+t('Mở Hỏi đáp →')+'</a>':'<button class="subtle" data-open="ask">'+t('Đặt câu hỏi →')+'</button>')+'</section>'+
    '<section class="panel">'+heading('Mua bán tài liệu','cart','market')+'<div class="mini-market">'+market+'</div></section></div>'+
    '<div class="pair"><section class="panel feature"><img src="'+image('study')+'" alt="" loading="lazy">'+heading('Thi thử','quiz')+'<p>'+t('Chọn đề luyện và xem lời giải.')+'</p><a class="primary" href="'+paths.quiz+'">'+t('Bắt đầu thi thử →')+'</a></section>'+
    '<section class="panel">'+heading('Cộng đồng học tập','people')+'<p class="section-intro">'+t('Chia sẻ mẹo ôn thi và trao đổi câu hỏi.')+'</p><a class="subtle" href="#community">'+t('Vào cộng đồng →')+'</a></section></div></div>'+
    '<aside class="panel assistant"><div class="assistant-top"><img src="'+image('assistant')+'" alt=""><h2>'+t('Trợ lý học tập')+'</h2><p>'+t('Chọn một tác vụ có sẵn')+'</p></div><div class="assistant-body">'+prompts.map(([label,symbol],index)=>'<button class="assistant-action" data-prompt="'+index+'">'+icon(symbol)+t(label)+'</button>').join('')+
    '<a class="subtle" href="'+paths.ai+'">'+t('Mở Hỏi AI →')+'</a></div></aside></div>';
}
const route = () => routeForPath(location.pathname);
const searchTerm = () => new URLSearchParams(location.search).get('q') || '';
function page(title, intro, content) {
  return '<div class="page-grid"><section class="panel section-banner"><h1 class="section-title">'+t(title)+'</h1><p class="section-intro">'+intro+'</p></section><section class="panel">'+content+'</section></div>';
}
function searchPage(term) {
  const query = normalize(term);
  const matches = (...fields) => fields.some((field)=>normalize(field).includes(query));
  const resources = term ? allDocuments().filter((d)=>matches(d.title,documentTitle(d),d.subject,t(d.subject),d.desc,
    documentDescription(d),d.seller||'',d.content?.en.title||'',d.content?.en.description||'')) : [];
  const found = term ? questions.filter((q)=>(!publicBoard || q.id.startsWith('local-')) && matches(q.title,questionTitle(q))) : [];
  const posts = term ? searchablePosts().filter((post)=>!post.id.startsWith('local-') && matches(post.title,postTitle(post),post.category,t(post.category))) : [];
  const content = cards(resources)+(found.length?'<div class="large-list"><h2>'+t('Câu hỏi')+'</h2>'+questionList(found)+'</div>':'')+
    (posts.length?'<div class="post-feed">'+posts.map((post)=>postCard(post,true)).join('')+'</div>':'');
  return page('Kết quả tìm kiếm',esc(term?t('Từ khóa “{query}”',{query:term}):t('Nhập từ khóa để tìm tài liệu và câu hỏi.')),content);
}
function updatePageChrome(current, term) {
  const address = location.pathname + location.search;
  if (renderedAddress === address) return;
  renderedAddress = address;
  selectMenuItem(current);
  document.body.dataset.page = current;
  document.title = t(sections.find(([id]) => id === current)?.[1] || 'Tìm kiếm') + ' | StudyHub Pororo';
  const rail = $('rail-art');
  const art = image(railImages[current] || 'study');
  if (rail.getAttribute('src') !== art) rail.src = art;
  $('query').value = current === 'search' ? term : '';
}
function selectMenuItem(current) {
  const activePath = paths[current];
  for (const link of $('nav').querySelectorAll('a')) {
    const active = link.getAttribute('href') === activePath;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}
let drawnNavigation;
let navigationItems;
function drawNavigation(items) {
  navigationItems = items;
  const links = items.filter(({id,icon:name})=>sections.some(([key])=>key===id) && Object.hasOwn(icons,name));
  const html = links.map(({id,label,icon:name})=>'<a class="nav-link" href="'+paths[id]+'">'+icon(name)+esc(t(label))+'</a>').join('');
  if (html === drawnNavigation) return;
  drawnNavigation = html;
  $('nav').innerHTML = html;
  selectMenuItem(route());
}
function updateAccountLink() {
  $('account-link').textContent = t(pororoApi.hasSession() ? 'Tài khoản' : 'Đăng nhập');
}
function updateLanguageChrome() {
  siteLanguage.update();
  document.querySelector('meta[name="description"]').content = t('StudyHub Pororo — tìm tài liệu, luyện thi và học cùng cộng đồng.');
  updateAccountLink();
  toggleMenu($('sidebar').classList.contains('open'));
}
let loadingNavigation = false;
async function refreshNavigation() {
  if (loadingNavigation || document.hidden) return;
  loadingNavigation = true;
  updateAccountLink();
  try {
    const items = await pororoApi.publicMenu();
    if (Array.isArray(items)) drawNavigation(items);
  } catch {
    // Keep the current menu during a temporary network interruption.
  } finally { loadingNavigation = false; }
}
function render() {
  const current=route(), term=searchTerm();
  updatePageChrome(current, term);
  $('main').innerHTML = Object.hasOwn(richPages,current) ? richPages[current]() : current==='search' ? searchPage(term) : home();
  updateInternalLinks($('main'));
  updateSavedCount();
}
function updateSavedCount() {
  $('saved-count').textContent=saved.size;
  const label = saved.size===1 && siteLanguage.get()==='en' ? 'Đã lưu một tài liệu' : 'Đã lưu {count} tài liệu';
  $('collection').setAttribute('aria-label',t(label,{count:saved.size}));
}
function internalDestination(link) {
  if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
  const url = new URL(link.href, location.href);
  const path = url.pathname.replace(/\/$/, '') || '/';
  if (url.origin === location.origin && !url.hash && localPages.has(path)) return url;
}
function warmPageArt(current) {
  for (const name of [pageBanners[current], railImages[current]]) {
    if (!name || warmedArt.has(name)) continue;
    warmedArt.add(name);
    const poster = new Image();
    poster.fetchPriority = 'low';
    poster.src = image(name);
    poster.decode?.().catch(() => warmedArt.delete(name));
  }
}
function showDestination(resetScroll) {
  if ($('dialog').open) {
    lastTrigger = null;
    $('dialog').close();
  }
  toggleMenu(false);
  render();
  if (route()==='courses') refreshCourseProgress();
  if (route()==='market') publicBoardRefresh();
  if (resetScroll) window.scrollTo(0, 0);
  const main = $('main');
  const title = main.querySelector('h1');
  if (title) {
    title.tabIndex = -1;
    title.focus({preventScroll:true});
  }
  pageAnimation?.cancel();
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    pageAnimation = main.animate?.([{opacity:.9}, {opacity:1}], {duration:150,easing:'ease-out'});
  }
}
function navigate(url) {
  if (url.href === location.href) {
    if ($('dialog').open) $('dialog').close();
    toggleMenu(false);
    window.scrollTo(0, 0);
    return;
  }
  history.pushState(null, '', url);
  showDestination(true);
}
function dialog(title, body) {
  $('dialog-title').textContent=title;
  $('dialog-content').innerHTML='<div class="dialog-copy">'+body+'</div>';
  updateInternalLinks($('dialog-content'));
  if (!$('dialog').open) {lastTrigger=document.activeElement; $('dialog').showModal();}
}
function showDoc(doc) {
  if (!doc) {toast('Tài liệu này không còn hiển thị.');return;}
  const body = doc.board ? '' : documentBody(doc);
  const action = doc.price
    ? '<span class="tag">'+t('Giá mẫu')+' '+money(doc.price)+'</span> <button class="primary" data-message="'+doc.id+'">'+t('Nhắn tin')+'</button>'
    : doc.content?.attachment && doc.content.downloads==='members' && !pororoApi.hasSession()
      ? '<a class="primary" href="/dang-nhap">'+t('Đăng nhập để tải tệp')+'</a>'
      : '<button class="primary" data-download="'+doc.id+'">'+t(doc.content?.attachment?'Tải tệp đính kèm':doc.content?'Tải nội dung đọc (.txt)':'Tải bài mẫu (.txt)')+'</button>';
  dialog(documentTitle(doc),'<img src="'+image(doc.art)+'" alt=""><p>'+esc(documentDescription(doc))+'</p>'+
    (body?'<p class="resource-reading">'+esc(body)+'</p>':'')+'<div class="actions">'+action+
    '<button class="secondary" data-save="'+doc.id+'" aria-pressed="'+saved.has(doc.id)+'">'+t(saved.has(doc.id)?'Bỏ lưu':'Lưu tài liệu')+'</button>'+
    reportButton(doc.board)+'</div>');
}
async function downloadDocument(id,button) {
  const doc = allDocuments().find((item)=>item.id===id);
  if (!doc) {toast('Tài liệu này không còn hiển thị.');return;}
  button.disabled = true;
  try {
    const attachment = doc.content?.attachment;
    const blob = attachment ? await pororoApi.resourceFile(attachment)
      : new Blob([documentTitle(doc),'\n\n',documentBody(doc)],{type:'text/plain;charset=utf-8'});
    pororoApi.saveBlob(blob,doc.id+'-studyhub-pororo.'+(attachment?attachment.split('.').at(-1):'txt'));
  } catch {
    toast('Chưa tải được tệp. Hãy kiểm tra quyền tải và thử lại.');
  } finally {
    button.disabled = false;
  }
}
function showQuiz() {
  const item=quiz[quizIndex];
  if (!item) {
    const score=answers.reduce((total,answer,index)=>total+Number(answer===quiz[index].correct),0);
    const review=quiz.map((q,i)=>'<p><strong>'+t('Câu {number}',{number:i+1})+' · '+t(answers[i]===q.correct?'Đúng':'Sai')+'</strong><br>'+
      esc(t('Đáp án: {answer}. {explanation}',{answer:t(q.options[q.correct]),explanation:t(q.why)}))+'</p>').join('');
    dialog(t('Kết quả thi thử'),'<p><strong>'+t('{score}/{total} câu đúng',{score,total:quiz.length})+'</strong></p>'+review+
      '<button class="primary" data-open="quiz">'+t('Làm lại')+'</button>');
    return;
  }
  dialog(t('Câu {number} / {total}',{number:quizIndex+1,total:quiz.length}),'<p>'+esc(t(item.prompt))+'</p>'+
    item.options.map((o,i)=>'<button class="secondary choice" data-answer="'+i+'">'+esc(t(o))+'</button>').join(''));
}
function showSaved() {
  dialog(t('Tài liệu đã lưu'),cards(allDocuments().filter(d=>saved.has(d.id))));
}
function toast(message) {
  clearTimeout(toastTimer);
  $('toast').textContent=t(message);
  toastTimer=setTimeout(()=>$('toast').textContent='',2600);
}
function open(name) {
  if (name==='about') dialog(t('Về StudyHub Pororo'),'<p>'+t('Bản mẫu thư viện học tập với tài liệu, hỏi đáp và đề thi thử. Dữ liệu đã lưu và câu hỏi mới được giữ trên trình duyệt này.')+'</p><p>'+t('Giá ở mục mua bán là dữ liệu minh họa. Trợ lý dùng câu trả lời có sẵn.')+'</p>');
  if (name==='saved') showSaved();
  if (name==='quiz') {quizIndex=0;answers=[];showQuiz();}
  if (name==='ask') dialog(t('Đặt câu hỏi'),'<form id="ask-form" class="dialog-copy"><label for="ask-title">'+t('Câu hỏi của bạn')+'</label><textarea id="ask-title" name="title" minlength="8" maxlength="180" required></textarea><button class="primary">'+t('Lưu câu hỏi')+'</button></form>');
}
function toggleMenu(force) {
  const expanded=typeof force==='boolean'?force:!$('sidebar').classList.contains('open');
  $('sidebar').classList.toggle('open',expanded);
  $('menu').setAttribute('aria-expanded',expanded);
  $('menu').setAttribute('aria-label',t(expanded?'Đóng menu':'Mở menu'));
}
document.addEventListener('click',(event)=>{
  if (!event.defaultPrevented && event.button===0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    const url = internalDestination(event.target.closest('a[href]'));
    if (url) {
      event.preventDefault();
      navigate(url);
      return;
    }
  }
  const button=event.target.closest('button');
  if (!button) return;
  const {doc,save,question,filter:subject,open:action,answer,prompt,download}=button.dataset;
  if (siteLanguage.set(button.dataset.language)) {
    const searchDraft = $('query').value;
    const chatDraft = $('ai-form')?.elements.message.value;
    const chatScroll = $('ai-stream')?.scrollTop;
    updateLanguageChrome();
    drawNavigation(navigationItems);
    renderedAddress = undefined;
    render();
    $('query').value = searchDraft;
    if (chatDraft !== undefined) $('ai-form').elements.message.value = chatDraft;
    if (chatScroll !== undefined) $('ai-stream').scrollTop = chatScroll;
    return;
  }
  if (button.id==='menu') toggleMenu();
  if (action) open(action);
  if (doc) showDoc(allDocuments().find(d=>d.id===doc));
  if (question) {const q=questions.find(item=>item.id===question); if(q) dialog(questionTitle(q),'<p>'+esc(t(q.answer))+'</p>');}
  if (subject) {filter=subject; $('library-panel').innerHTML=libraryPanel(); [...$('library-panel').querySelectorAll('[data-filter]')].find(b=>b.dataset.filter===subject)?.focus();}
  if (save) {
    if (saved.has(save)) saved.delete(save); else saved.add(save);
    const persistent=write('nm-saved',[...saved]);
    updateSavedCount();
    document.querySelectorAll('[data-save="'+save+'"]').forEach(b=>b.setAttribute('aria-pressed',saved.has(save)));
    if ($('dialog-title').textContent===t('Tài liệu đã lưu')) showSaved();
    else if (button.closest('dialog') && !button.classList.contains('bookmark')) button.textContent=t(saved.has(save)?'Bỏ lưu':'Lưu tài liệu');
    toast(persistent?(saved.has(save)?'Đã lưu tài liệu':'Đã bỏ lưu'):'Đã cập nhật cho phiên hiện tại');
  }
  if (answer!==undefined) {answers.push(Number(answer)); quizIndex++; showQuiz();}
  if (prompt!==undefined) {const [title,,body]=prompts[Number(prompt)];dialog(t(title),'<p>'+t(body)+'</p>'+(prompt==='2'?'<button class="primary" data-open="quiz">'+t('Mở đề thử')+'</button>':prompt==='3'?'':'<a class="text-link" href="#'+(prompt==='0'?'qa':'library')+'">'+t('Xem thêm →')+'</a>'));}
  if (download) downloadDocument(download,button);
});
document.addEventListener('submit',(event)=>{
  const form=event.target;
  if (form.id==='search') {
    event.preventDefault();
    const query = $('query').value.trim();
    if (query) {
      const url = new URL(form.action);
      url.searchParams.set('q', query);
      navigate(url);
    }
  }
  if (form.id==='ask-form') {
    event.preventDefault();
    const title=String(new FormData(form).get('title')).trim();
    if (title.length<8) {toast('Nhập ít nhất 8 ký tự.');return;}
    const item={id:'local-'+Date.now(), title, answer:'Câu hỏi đã lưu trên trình duyệt này. Chưa có câu trả lời.'};
    questions.unshift(item);
    const persistent=write('nm-questions',questions.filter(q=>q.id.startsWith('local-')));
    $('dialog').close();
    render();
    toast(persistent?'Đã lưu câu hỏi':'Đã thêm câu hỏi cho phiên hiện tại');
  }
});
document.addEventListener('keydown',(event)=>{
  if ((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'&&!$('dialog').open) {event.preventDefault();$('query').focus();}
  if (event.key==='Escape') toggleMenu(false);
});
$('dialog').addEventListener('click',(event)=>{
  if(event.target===$('dialog') || event.target.closest('a[href^="#"]')) $('dialog').close();
});
$('dialog').addEventListener('close',()=>{if(lastTrigger?.isConnected) lastTrigger.focus({preventScroll:true});});
window.addEventListener('popstate',()=> {
  if (renderedAddress !== location.pathname + location.search) showDestination(false);
});
window.addEventListener('hashchange',()=> {
  if (migrateLegacyRoute()) showDestination(true);
});
function warmFromLink(event) {
  const url = internalDestination(event.target.closest('a[href]'));
  if (url && url.pathname !== location.pathname) warmPageArt(routeForPath(url.pathname));
}
if (!navigator.connection?.saveData && !navigator.connection?.effectiveType?.endsWith('2g')) {
  document.addEventListener('pointerover', warmFromLink);
  document.addEventListener('focusin', warmFromLink);
  if (!navigator.connection?.effectiveType || navigator.connection.effectiveType === '4g') {
    window.addEventListener('load', () => {
      const warmBanners = () => Object.keys(pageBanners).forEach(warmPageArt);
      if (window.requestIdleCallback) window.requestIdleCallback(warmBanners, {timeout:2000});
      else window.setTimeout(warmBanners, 500);
    }, {once:true});
  }
}
drawNavigation(sections.map(([id,label,symbol])=>({id,label,icon:symbol})));
let catalogVersion;
let loadingCatalog = false;
async function refreshCatalog() {
  if (document.hidden || loadingCatalog) return;
  loadingCatalog = true;
  try {
    const data = await pororoApi.publicCatalog();
    const version = JSON.stringify(data);
    if (!data || !Array.isArray(data.resources) || !Array.isArray(data.featured) || version===catalogVersion) return;
    catalogVersion = version;
    publicCatalog = {featured:data.featured,resources:data.resources.map(({id,content})=>({
      id,content,price:0,title:content.vi.title,desc:content.vi.description,
      subject:content.subject,art:content.art,format:content.format
    }))};
    if (['home','library','search'].includes(route())) render();
  } catch {
    // Keep the last catalogue available during a connection interruption.
  } finally { loadingCatalog = false; }
}
function refreshPublicData() {
  if (document.hidden) return;
  refreshNavigation();
  refreshCatalog();
  publicLearningRefresh();
  publicBoardRefresh();
  refreshCourseProgress();
}
document.addEventListener('visibilitychange', refreshPublicData);
window.addEventListener('storage',(event)=>{
  if (event.key === pororoApi.menuUpdateKey || event.key === pororoApi.storageKey) refreshNavigation();
  if (event.key === pororoApi.catalogUpdateKey || event.key === pororoApi.storageKey) refreshCatalog();
  if (event.key === pororoApi.storageKey) {
    resetCourseProgress();
    if (!pororoApi.hasSession()) {
      learningContent = undefined;
      sellerInbox = [];
      messagingThread = undefined;
      if ($('dialog').open) $('dialog').close();
      render();
    }
    publicLearningRefresh();
    publicBoardRefresh();
  }
  if (event.key === pororoApi.learningUpdateKey) publicLearningRefresh();
  if (event.key === pororoApi.boardUpdateKey) publicBoardRefresh();
});
window.setInterval(refreshPublicData, 30000);
$('search-icon').innerHTML=icon('search');
$('menu').innerHTML=icon('menu');
restorePagePreferences();
updateLanguageChrome();
migrateLegacyRoute();
render();
refreshPublicData();
