const pororoApi = (() => {
  const url = 'https://avrrqpftewirllqkbtnl.supabase.co';
  const key = 'sb_publishable_6u6eOn03IKe1rZzvSSHRJg_HKmz3_Pf';
  const storageKey = 'pororo-auth-v1';
  const usernameSuffix = '@accounts.studyhub-pororo.vercel.app';
  const menuUpdateKey = 'pororo-menu-published';
  const catalogUpdateKey = 'pororo-catalog-published';
  const learningUpdateKey = 'pororo-learning-published';
  const boardUpdateKey = 'pororo-board-published';
  const resourceBucket = 'pororo-resources';
  let loadingClient;

  function client() {
    if (!loadingClient) {
      loadingClient = import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.94.1/+esm')
        .then(({createClient}) => createClient(url, key, {auth:{storageKey,detectSessionInUrl:false}}))
        .catch((error) => { loadingClient = undefined; throw error; });
    }
    return loadingClient;
  }

  function hasSession() {
    try { return Boolean(localStorage.getItem(storageKey)); }
    catch { return false; }
  }

  async function rpc(name, args = {}) {
    const {data, error} = await (await client()).rpc(name, args);
    if (error) throw error;
    return data;
  }

  async function manageAccount(action, fields) {
    const {data,error} = await (await client()).auth.getSession();
    if (error || !data.session) throw new Error('PORORO_FORBIDDEN');
    const result = await fetch(url+'/functions/v1/pororo-accounts',{
      method:'POST',
      headers:{apikey:key,Authorization:'Bearer '+data.session.access_token,'Content-Type':'application/json'},
      body:JSON.stringify({action,...fields}),
      cache:'no-store',
      signal:AbortSignal.timeout(20000)
    });
    const content = await result.json().catch(()=>null);
    if (!result.ok) throw new Error(content?.error || (result.status===401?'PORORO_FORBIDDEN':'PORORO_ACCOUNTS_UNAVAILABLE'));
    return content;
  }

  async function readPublic(name) {
    if (hasSession()) return rpc(name);
    const response = await fetch(url + '/rest/v1/rpc/' + name, {
      headers: {apikey:key},
      cache: 'no-store',
      signal: AbortSignal.timeout(6500)
    });
    if (!response.ok) throw new Error('Public data unavailable');
    return response.json();
  }

  function announce(key) {
    try { localStorage.setItem(key, String(Date.now())); }
    catch { /* Other tabs can still refresh from the server. */ }
  }

  async function resourceFile(path) {
    const {data,error} = await (await client()).storage.from(resourceBucket).download(path);
    if (error) throw error;
    return data;
  }

  function saveBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }

  return {
    client, rpc, hasSession, manageAccount, usernameSuffix, resourceFile, saveBlob, resourceBucket, storageKey, menuUpdateKey, catalogUpdateKey, learningUpdateKey, boardUpdateKey,
    publicMenu:()=>readPublic('pororo_public_menu'), publicCatalog:()=>readPublic('pororo_public_catalog'),
    publicLearning:()=>readPublic('pororo_public_learning'), publicBoard:()=>readPublic('pororo_public_board'),
    announceMenu:()=>announce(menuUpdateKey), announceCatalog:()=>announce(catalogUpdateKey),
    announceLearning:()=>announce(learningUpdateKey), announceBoard:()=>announce(boardUpdateKey)
  };
})();
