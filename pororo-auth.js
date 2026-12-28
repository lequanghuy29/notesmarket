const pororoApi = (() => {
  const url = 'https://avrrqpftewirllqkbtnl.supabase.co';
  const key = 'sb_publishable_6u6eOn03IKe1rZzvSSHRJg_HKmz3_Pf';
  const storageKey = 'pororo-auth-v1';
  const menuUpdateKey = 'pororo-menu-published';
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

  async function publicMenu() {
    if (hasSession()) return rpc('pororo_public_menu');
    const response = await fetch(url + '/rest/v1/rpc/pororo_public_menu', {
      headers: {apikey:key},
      cache: 'no-store',
      signal: AbortSignal.timeout(6500)
    });
    if (!response.ok) throw new Error('Menu unavailable');
    return response.json();
  }

  function announceMenu() {
    try { localStorage.setItem(menuUpdateKey, String(Date.now())); }
    catch { /* Other tabs can still refresh the menu from the server. */ }
  }

  return {client, rpc, publicMenu, hasSession, announceMenu, storageKey, menuUpdateKey};
})();
