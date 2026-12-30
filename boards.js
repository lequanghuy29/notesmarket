let publicBoard;
let sellerInbox=[];
let refreshingBoard=false;
let messagingThread;

function boardText(data,key) {
  return siteLanguage.get()==='en' && data[key+'_en'] ? data[key+'_en'] : data[key] || '';
}
function boardPosts(community) {
  return publicBoard?.filter((entry)=>entry.kind===(community?'community':'qa') && !schoolLevelTopic(entry.content.title,entry.content.title_en,...(entry.content.tags??[]))).map((entry)=>({
    id:entry.id,name:entry.name,category:entry.content.category,art:entry.content.art,
    title:entry.content.title,body:entry.content.body,tags:entry.content.tags??[entry.content.category],
    document:entry.content.document,board:entry
  }));
}
function boardListings() {
  const local=read('nm-listings').filter((item)=>!schoolLevelTopic(item.title));
  if (!publicBoard) return [...local,...[...marketSamples,...docs.filter((item)=>item.price)].filter((item)=>!schoolLevelTopic(item.title))];
  const listings=publicBoard.filter((item)=>item.kind==='market' && !schoolLevelTopic(item.content.title,item.content.title_en)).map((item)=>({
    id:item.id,title:item.content.title,body:item.content.body,desc:item.content.body,
    subject:item.content.category,price:item.content.price,art:item.content.art||'cover-writing',seller:item.name,board:item
  }));
  return [...local,...listings];
}
function boardReplies(id) {
  return publicBoard?.filter((entry)=>entry.kind==='reply' && entry.parent===id) ?? [];
}
function requireBoardSignIn() {
  if (pororoApi.hasSession())return true;
  dialog(t('Đăng nhập'),'<p>'+t('Đăng nhập để đăng bài, nhắn tin hoặc gửi báo cáo.')+'</p><a class="primary" href="/dang-nhap">'+t('Đăng nhập')+'</a>');
  return false;
}
function reportButton(item) {
  return item && !item.mine?'<button class="secondary" data-report-board="'+item.id+'">'+t('Báo cáo')+'</button>':'';
}
function postReport(id) {
  if (!requireBoardSignIn())return;
  dialog(t('Báo cáo'),'<form id="board-report-form" class="dialog-copy" data-id="'+id+'"><label>'+t('Lý do báo cáo')+
    '<textarea name="reason" minlength="5" maxlength="500" required></textarea></label><button class="primary">'+t('Gửi báo cáo')+'</button></form>');
}
function boardSubmissionButton() {
  return featureButton('Nội dung của tôi','board-mine','secondary');
}
async function myBoardItems() {
  if (!requireBoardSignIn())return;
  try {
    const items=await pororoApi.rpc('pororo_my_board');
    const states={pending:'Chờ duyệt',published:'Đã xuất bản',hidden:'Đã ẩn',rejected:'Đã từ chối'};
    dialog(t('Nội dung của tôi'),items.map((item)=>'<p><strong>'+esc(item.title)+'</strong> · '+t(states[item.status])+
      (item.note?'<br>'+esc(item.note):'')+'</p>').join('') || '<p>'+t('Bạn chưa có nội dung nào.')+'</p>');
  } catch {toast('Chưa tải được nội dung. Hãy thử lại.');}
}
async function publicBoardRefresh({redraw = true} = {}) {
  if (refreshingBoard) return;
  refreshingBoard=true;
  const hasAccount=pororoApi.hasSession();
  try {
    const [items,inbox]=await Promise.all([pororoApi.publicBoard(),
      hasAccount && route()==='market'?pororoApi.rpc('pororo_seller_inbox').catch(()=>[]):Promise.resolve(sellerInbox)]);
    if (!Array.isArray(items) || hasAccount!==pororoApi.hasSession())return;
    const changed=JSON.stringify(items)!==JSON.stringify(publicBoard) || JSON.stringify(inbox)!==JSON.stringify(sellerInbox);
    publicBoard=items;sellerInbox=hasAccount?inbox:[];
    if (changed && redraw) {
      if (boardPage(route())) render();
      else updateSavedCount();
    }
  } catch { /* Keep the last public board during a request failure. */ }
  finally { refreshingBoard=false; }
}
function marketInbox() {
  return sellerInbox.length?sellerInbox.map((item,index)=>'<button data-seller-inbox="'+index+'">'+avatar(item.name)+
    '<span><strong>'+esc(item.name)+'</strong><small>'+esc(item.body)+'</small></span></button>').join('') : '';
}
async function showSellerThread(listing,buyer=null,message=null) {
  if (!requireBoardSignIn())return;
  const documentItem=allDocuments().find((doc)=>doc.id===listing);
  if (documentItem?.board?.mine && !buyer) {
    toast('Chọn người mua trong hộp thư để trả lời.');return;
  }
  try {
    const thread=await pororoApi.rpc('pororo_seller_thread',{listing,buyer_id:buyer,message});
    messagingThread={listing,buyer};
    dialog(t('Trò chuyện với {name}',{name:thread.name}),thread.messages.map((item)=>
      '<p class="reply-box '+(item.mine?'mine':'')+'">'+esc(item.body)+'</p>').join('')+
      '<form class="dialog-copy" id="live-seller-form"><input name="message" aria-label="'+t('Tin nhắn')+
      '" placeholder="'+t('Nhập tin nhắn...')+'" required maxlength="800"><button class="primary">'+t('Gửi tin nhắn')+'</button></form>');
    if(message)publicBoardRefresh();
  } catch {toast('Chưa mở được cuộc trò chuyện. Hãy thử lại.');}
}
async function submitBoardForm(form,field) {
  if (!requireBoardSignIn())return;
  const button=form.querySelector('[type="submit"],button:not([type])');
  if(button?.disabled)return;
  if(button)button.disabled=true;
  try {
    if (form.id==='board-report-form') {
      await pororoApi.rpc('pororo_report_board',{item_id:form.dataset.id,report_reason:field('reason')});
      $('dialog').close();toast('Đã gửi báo cáo.');
    } else if (form.id==='live-seller-form') {
      if(messagingThread && field('message'))await showSellerThread(messagingThread.listing,messagingThread.buyer,field('message'));
    } else if (form.id==='reply-form') {
      if(!field('body'))return;
      await pororoApi.rpc('pororo_submit_board',{item_kind:'reply',input:{title:'',body:field('body'),category:''},parent:form.dataset.id});
      pororoApi.announceBoard();await publicBoardRefresh({redraw:false});
      openPost(form.dataset.id);render();toast('Đã đăng trả lời.');
    } else {
      const listing=form.id==='listing-form';
      await pororoApi.rpc('pororo_submit_board',{item_kind:listing?'market':route()==='community'?'community':'qa',
        input:{title:field('title'),body:field('body'),category:field(listing?'subject':'category'),price:listing?Number(field('price')):null}});
      $('dialog').close();toast('Đã gửi nội dung để duyệt.');
    }
  } catch {toast('Chưa gửi được nội dung. Kiểm tra thông tin rồi thử lại.');}
  finally { if(button)button.disabled=false; }
}

document.addEventListener('click',(event)=>{
  const button=event.target.closest('button');
  if(!button)return;
  if(button.dataset.reportBoard)postReport(button.dataset.reportBoard);
  if(button.dataset.feature==='board-mine')myBoardItems();
  if(button.dataset.sellerInbox!==undefined) {
    const item=sellerInbox[Number(button.dataset.sellerInbox)];
    if(item)showSellerThread(item.item_id,item.buyer);
  }
});
document.addEventListener('submit',(event)=>{
  const form=event.target;
  if(!['board-report-form','live-seller-form'].includes(form.id))return;
  event.preventDefault();
  const fields=new FormData(form);
  submitBoardForm(form,(name)=>String(fields.get(name)||'').trim());
});
