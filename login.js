const pilih=()=>{$('pin').hidden=$('role').value=='User'};
document.addEventListener('change',ev=>{if(ev.target.id=='role')pilih()});
document.addEventListener('click',ev=>{if(!ev.target.closest('[data-a=login]'))return;
const role=$('role').value;
if(!masuk(role,$('pin').value))return say('PIN salah.');
location.href=HALAMAN[role]});
pilih();
