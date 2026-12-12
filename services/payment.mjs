// Provider contract: present(order) returns a message and choices.
// The sandbox issues no invoices and performs no network requests.
export const sandbox = {
  present({title,amount,currency}) {
    return {text:`Песочница · ${title} · ${amount} ${currency}`,choices:{'Оплачено':'paid','Ожидается':'pending','Не прошло':'failed'}};
  }
};
