// Обложка в том виде, в каком она пришла, до того как её коснутся остальные скрипты.
export const cover = { html: document.body.innerHTML, data: { ...document.body.dataset }, title: document.title };
