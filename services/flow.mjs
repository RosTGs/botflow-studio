function keys(obj, allowed) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj) || Object.keys(obj).some(k => !allowed.includes(k))) throw Error('Неизвестное поле в сценарии');
}
function check(value) { if (!value) throw Error('Проверьте узлы, старт, переходы и параметры оплаты'); }
const str = s => typeof s === 'string' && s.length <= 4000;
export function validate(flow) {
  keys(flow,['version','nodes','edges']);
  check(flow.version === 1 && Array.isArray(flow.nodes) && flow.nodes.length > 0 && flow.nodes.length <= 500 && Array.isArray(flow.edges) && flow.edges.length <= 2500);
  const ids = new Set();
  for (const {id,position,data} of flow.nodes) {
    check(str(id) && id && !ids.has(id)); ids.add(id);
    keys(position,['x','y']); check(Number.isFinite(position.x) && Number.isFinite(position.y));
    keys(data,['message','isEntrypoint','payment','keyboard','delay_seconds']);
    check(str(data.message) && data.message.trim() && [undefined,true,false].includes(data.isEntrypoint));
    check(data.delay_seconds === undefined || (Number.isFinite(data.delay_seconds) && data.delay_seconds >= 0 && data.delay_seconds <= 120));
    if (data.keyboard !== undefined) check(Array.isArray(data.keyboard) && data.keyboard.every(row => Array.isArray(row) && row.length && row.every(b => str(b) && b.trim())));
    if (data.payment !== undefined) {
      keys(data.payment,['provider','title','amount','currency']);
      check(!data.keyboard?.length && data.payment.provider === 'sandbox' && str(data.payment.title) && data.payment.amount > 0 && Number.isFinite(data.payment.amount) && /^[A-Z]{3}$/.test(data.payment.currency));
    }
  }
  flow.nodes.forEach(n => keys(n,['id','position','data']));
  check(flow.nodes.filter(n=>n.data.isEntrypoint).length === 1);
  const edgeIds = new Set();
  for (const edge of flow.edges) {
    keys(edge,['id','source','target','label']);
    check(str(edge.id) && edge.id && !edgeIds.has(edge.id) && ids.has(edge.source) && ids.has(edge.target) && str(edge.label));
    edgeIds.add(edge.id);
  }
  return flow;
}
