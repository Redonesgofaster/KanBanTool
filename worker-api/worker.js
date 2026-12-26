export default {
  async fetch(request, env) {
    const corsHeaders = {
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '*',
      'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const url = new URL(request.url);
    if (url.pathname !== '/api/board') {
      return new Response('Not found', { status: 404, headers: corsHeaders });
    }

    // Optional write protection (recommended even behind Cloudflare Access)
    if (request.method === 'PUT' && env.WRITE_TOKEN) {
      const auth = request.headers.get('Authorization') || '';
      if (auth !== `Bearer ${env.WRITE_TOKEN}`) {
        return new Response('Unauthorized', { status: 401, headers: corsHeaders });
      }
    }

    if (request.method === 'GET') {
      const raw = await env.BOARD_KV.get('BOARD_STATE');
      return new Response(raw || JSON.stringify(defaultBoard()), {
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      });
    }

    if (request.method === 'PUT') {
      const body = await request.text();
      // Basic sanity guard (max ~1MB)
      if (body.length > 1_000_000) {
        return new Response('Payload too large', { status: 413, headers: corsHeaders });
      }
      JSON.parse(body); // validate JSON
      await env.BOARD_KV.put('BOARD_STATE', body);
      return new Response(JSON.stringify({ ok: true, updatedAt: new Date().toISOString() }), {
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      });
    }

    return new Response('Method not allowed', { status: 405, headers: corsHeaders });
  },
};

function defaultBoard() {
  return {
    xp: 0,
    streak: 1,
    boss: {
      name: 'Release Gatekeeper',
      maxHp: 300,
      hp: 300,
      reward: 'Ship v1.0 & take Friday afternoon off',
      defeatedCount: 0,
    },
    cards: [
      {
        id: 'c1',
        title: 'Wire Worker + KV binding',
        column: 'active',
        points: 50,
        bossDamage: 50,
        assignee: 'Sam',
        due: '',
        tags: ['infra'],
        description: 'Connect /api/board to Pages.',
        checks: [],
      },
    ],
  };
}
