// A fake Supabase client for unit tests. Records calls; returns what each test sets up.
// Test-only: never imported by src/.

export function fakeSupabase(setup = {}) {
  const calls = [];
  const rpcResults = {
    registration_mode: 'invite',
    is_flag_enabled: true,
    username_available: true,
    invitation_is_valid: true,
    ...setup.rpc,
  };
  const tables = setup.tables || {};
  let session = setup.session || null;
  const query = (table) => {
    const q = {
      _filters: [],
      select: () => q,
      eq: (col, val) => (q._filters.push([col, val]), q),
      order: () => q,
      maybeSingle: async () => {
        calls.push(['from', table, q._filters]);
        const rows = tables[table] || [];
        return { data: rows[0] ?? null, error: setup.tableError?.[table] || null };
      },
      then: (resolve) => resolve({ data: tables[table] || [], error: setup.tableError?.[table] || null }),
    };
    return q;
  };
  return {
    calls,
    rpc: async (name, args) => {
      calls.push(['rpc', name, args]);
      if (setup.rpcError?.[name]) return { data: null, error: setup.rpcError[name] };
      const v = rpcResults[name];
      return { data: typeof v === 'function' ? v(args) : v, error: null };
    },
    from: (table) => query(table),
    auth: {
      signUp: async (args) => {
        calls.push(['signUp', args]);
        return setup.signUp || { data: { user: { id: 'u1' }, session: null }, error: null };
      },
      signInWithPassword: async (args) => {
        calls.push(['signIn', args]);
        const r = setup.signIn || { data: {}, error: null };
        if (!r.error) session = setup.sessionAfterSignIn || { user: { id: 'u1', email: args.email } };
        return r;
      },
      getSession: async () => ({ data: { session } }),
      signOut: async () => {
        calls.push(['signOut']);
        session = null;
        return { error: null };
      },
      resetPasswordForEmail: async (email, opts) => {
        calls.push(['reset', email, opts]);
        return setup.reset || { data: {}, error: null };
      },
      updateUser: async (args) => {
        calls.push(['updateUser', args]);
        return setup.updateUser || { data: {}, error: null };
      },
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    },
  };
}
