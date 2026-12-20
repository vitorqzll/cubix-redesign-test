// Interfaces navegáveis de demonstração. Não autentica contas nem inicia pagamentos.
import { refreshWallets } from "../wallet.js";
import { friends } from "../data/friends.js";
import { ME } from "../data/conversations.js";
import { messages } from "./inbox.js";

export const RECHARGE_PACKS = Object.freeze([
  [100,99,"01_Moedas.png",0], [500,499,"02_Pilha_Pequena.png",0],
  [1000,999,"03_Pilha_Grande.png",0], [2750,2499,"04_Caixa_de_Madeira.png",10],
  [6000,4999,"05_Bau_do_Tesouro.png",20], [14000,9999,"06_Cofre_Forte.png",40]
]);
const number = new Intl.NumberFormat("pt-BR");
const money = new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"});
const price = cents => "US" + money.format(cents / 100);
const TEST_CODE = "123456";
export const OWN_RECIPIENT = Object.freeze({ id: ME, name: "Minha conta" });
export function filterRecipients(query, contacts = friends()) {
  const term = String(query).trim().toLocaleLowerCase("pt-BR");
  return contacts.filter(person => String(person.id).includes(term) || person.name.toLocaleLowerCase("pt-BR").includes(term));
}
export const recipientLabel = person => person.name + " · ID " + person.id;


export function mountRecharge(root,{signal}) {
  const q = selector => root.querySelector(selector);
  const dialog = q(".sb-recharge-preview");
  const grid = q("[data-recharge-packs]");
  const form = q("[data-recharge-custom]");
  const input = form.elements.quantity;
  const estimate = q("[data-estimate]");
  refreshWallets(root);
  const recipientDialog = q(".sb-recipient-dialog");
  const recipientSearch = q("[data-recipient-search]");
  const recipientList = q("[data-recipient-list]");
  const recipientButton = q("[data-recipient-open]");
  let recipient = OWN_RECIPIENT;
  function chooseRecipient(person) {
    recipient = person;
    q("[data-recipient-label]").textContent = recipientLabel(person);
    recipientDialog.close();
    recipientButton.focus();
  }
  function renderRecipients() {
    const matches = filterRecipients(recipientSearch.value);
    recipientList.replaceChildren();
    for (const person of [OWN_RECIPIENT, ...matches]) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "sb-recipient-row";
      button.setAttribute("aria-pressed", String(person.id === recipient.id));
      const label = document.createElement("span");
      const name = document.createElement("strong");
      name.textContent = person.name;
      const id = document.createElement("small");
      id.textContent = "ID: " + person.id;
      label.append(name,id);
      const check = document.createElement("img");
      check.src = "./assets/icons/event-check.svg";
      check.alt = "";
      button.append(label,check);
      button.addEventListener("click", () => chooseRecipient(person));
      recipientList.append(button);
    }
    q("[data-recipient-empty]").hidden = matches.length > 0 || !recipientSearch.value.trim();
  }
  recipientButton.addEventListener("click", () => {
    recipientSearch.value = "";
    renderRecipients();
    recipientDialog.showModal();
  },{signal});
  recipientSearch.addEventListener("input",renderRecipients,{signal});
  q("[data-recipient-close]").addEventListener("click",()=>recipientDialog.close(),{signal});
  recipientDialog.addEventListener("click",e=>{if(e.target===recipientDialog)recipientDialog.close();},{signal});
  const notices = q("[data-recharge-notices]");
  for (const item of messages) {
    const link = document.createElement("a");
    link.href = "#profile/inbox/" + item.id;
    link.className = "sb-notice-link";
    if (!item.read) link.classList.add("unread");
    const name = document.createElement("strong");
    name.textContent = item.title;
    const date = document.createElement("span");
    date.textContent = item.date;
    link.append(name,date);
    notices.append(link);
  }
  q(".sb-unread").hidden = messages.every(message => message.read);
  function preview(quantity,cents,custom = false) {
    q("[data-preview-recipient]").textContent = recipientLabel(recipient);
    q("[data-preview-receives]").textContent = recipient.id === ME ? "Você receberá" : "O destinatário receberá";
    q("[data-preview-amount]").textContent = number.format(quantity);
    q("[data-preview-price]").textContent = price(cents);
    q("[data-preview-label]").textContent = custom ? "Valor estimado" : "Preço do pacote";
    if (!dialog.open) dialog.showModal();
  }
  function selectPack(button) {
    grid.querySelectorAll(".sb-pack").forEach(card => {
      card.setAttribute("aria-pressed",String(card === button));
    });
  }
  for (const [quantity,cents,asset,bonus] of RECHARGE_PACKS) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "sb-pack";
    card.setAttribute("aria-pressed","false");
    card.setAttribute("aria-label",number.format(quantity) + " Cubbies por " + price(cents));
    // Dados fixos do catálogo, não provenientes de entradas de usuários.
    card.innerHTML = `<span class="sb-pack-image"><img src="./assets/recharge/${asset}" alt=""></span><span class="sb-pack-info"><strong>${number.format(quantity)} Cubbies</strong><span class="sb-pack-price">${price(cents)}</span></span>${bonus ? '<span class="sb-bonus">+'+bonus+'%</span>' : ''}<img class="sb-pack-check" src="./assets/icons/event-check.svg" alt="">`;
    card.addEventListener("click",() => { selectPack(card); preview(quantity,cents); },{signal});
    grid.append(card);
  }
  function customQuantity() {
    return /^[1-9][0-9]{0,14}$/.test(input.value) ? Number(input.value) : 0;
  }
  input.addEventListener("input",() => {
    const quantity = customQuantity();
    estimate.hidden = !quantity;
    estimate.querySelector("strong").textContent = quantity ? price(quantity) : "";
  },{signal});
  form.addEventListener("submit",event => {
    event.preventDefault();
    const quantity = customQuantity();
    if (!quantity) return;
    selectPack(null); preview(quantity,quantity,true);
  },{signal});
  q("[data-preview-close]").addEventListener("click",()=>dialog.close(),{signal});
  dialog?.addEventListener("click",e=>{if(e.target===dialog)dialog.close();},{signal});
  const menus = [...root.querySelectorAll(".sb-popover")];
  menus.forEach(menu => menu.querySelector("summary").addEventListener("click",()=>{
    menus.filter(other=>other!==menu).forEach(other=>other.open=false);
  },{signal}));
  document.addEventListener("click",e=>{menus.forEach(menu=>{if(!menu.contains(e.target))menu.open=false;});},{signal});
  document.addEventListener("keydown",e=>{if(e.key==="Escape")menus.forEach(menu=>{if(menu.open){menu.open=false;menu.querySelector("summary").focus();}});},{signal});
}

export function mountAuth(root,{signal,navigate}) {
  const q = selector => root.querySelector(selector);
  const form = q("[data-auth-form]");
  const fields = form.elements;
  const step = form.dataset.authForm;
  const feedback = q("[data-auth-feedback]");
  const dialog = q("[data-auth-dialog]");
  let cooldown, photoUrl, codeEmail = "";
  function status(message,error=false) {
    feedback.hidden = !message; feedback.textContent = message;
    feedback.classList.toggle("is-error",error);
  }
  function checkPasswords() {
    if (fields.password.value !== fields.confirm.value) {
      status("As senhas não coincidem.",true); fields.confirm.focus(); return false;
    }
    return true;
  }
  form.addEventListener("submit",e=>{
    e.preventDefault(); status("");
    switch(step) {
      case "login": navigate("games"); break;
      case "register": if(checkPasswords())navigate("auth/verify"); break;
      case "verify":
        if (!codeEmail || codeEmail !== fields.email.value || fields.code.value !== TEST_CODE) {
          status("Código inválido. Verifique o código de teste e o e-mail.",true); return;
        }
        navigate("auth/onboarding"); break;
      case "onboarding":
        if(fields.photo.value==="custom" && !photoUrl) {status("Selecione uma foto válida.",true);return;}
        navigate("games"); break;
      case "recover":
        status("Link de teste disponível abaixo. Nenhum e-mail foi enviado.");
        q("[data-test-reset]").hidden=false; break;
      case "redefine": if(checkPasswords())navigate("auth"); break;
      case "totp":
        if(fields.code.value!==TEST_CODE){status("Código incorreto. Utilize o código de teste.",true);return;}
        navigate("games"); break;
    }
  },{signal});
  root.querySelectorAll("[data-password]").forEach(button=>{
    const input=button.previousElementSibling;
    button.addEventListener("click",()=>{
      const visible = input.type==="password";
      input.type=visible?"text":"password";
      button.textContent=visible?"Ocultar":"Mostrar";
      button.setAttribute("aria-label",visible?"Ocultar senha":"Mostrar senha");
      button.setAttribute("aria-pressed",String(visible));
    },{signal});
  });
  root.querySelectorAll("[data-provider]").forEach(button=>button.addEventListener("click",()=>{
    q("#auth-dialog-title").textContent="Continuar com "+button.dataset.provider;
    q("[data-auth-dialog-copy]").textContent="O provedor não será conectado nesta demonstração. Você pode navegar pelo cadastro de teste sem usar uma conta real.";
    dialog.showModal();
  },{signal}));
  q("[data-dialog-cancel]")?.addEventListener("click",()=>dialog.close(),{signal});
  q("[data-dialog-continue]")?.addEventListener("click",()=>{dialog.close();navigate("auth/onboarding");},{signal});
  dialog?.addEventListener("click",e=>{if(e.target===dialog)dialog.close();},{signal});

  if(step==="verify") {
    const send=q("[data-send-code]"), next=q("[data-code-continue]"), codeStatus=q("[data-code-status]");
    send.addEventListener("click",()=>{
      if(!fields.email.reportValidity())return;
      codeEmail=fields.email.value; fields.code.disabled=false; fields.code.value="";
      q("[data-code-section]").hidden=false; next.disabled=false;
      codeStatus.textContent="Código de teste: 123456. Nenhum e-mail foi enviado.";
      let seconds=30;
      send.disabled=true; send.textContent="Reenviar em "+seconds+"s";
      clearInterval(cooldown);
      cooldown=setInterval(()=>{
        if(--seconds<=0){clearInterval(cooldown);send.disabled=false;send.textContent="Reenviar código";}
        else send.textContent="Reenviar em "+seconds+"s";
      },1000);
      fields.code.focus();
    },{signal});
    fields.email.addEventListener("input",()=>{
      if(fields.email.value!==codeEmail){
        codeEmail="";fields.code.disabled=true;next.disabled=true;
        q("[data-code-section]").hidden=true;
        clearInterval(cooldown);send.disabled=false;send.textContent="Enviar código";
      }
    },{signal});
  }

  if(step==="onboarding") {
    const viewer=q("[data-character-preview]");
    const photoField=q("[data-photo-field]");
    const file=fields.photoFile;
    viewer.dataset.character=fields.character.value;
    form.addEventListener("change",()=>{
      viewer.dataset.character=fields.character.value;
      const custom=fields.photo.value==="custom";
      photoField.hidden=!custom;
      file.disabled=!custom; file.required=custom;
    },{signal});
    file.addEventListener("change",()=>{
      if(photoUrl)URL.revokeObjectURL(photoUrl);
      photoUrl=undefined;
      q("[data-photo-preview]").src="./assets/icons/user.svg";
      const selected=file.files[0];
      if(!selected)return;
      if(!["image/png","image/jpeg","image/webp"].includes(selected.type)||selected.size>3*1024*1024){
        file.value="";status("Use PNG, JPG ou WebP com até 3 MB.",true);return;
      }
      photoUrl=URL.createObjectURL(selected);
      q("[data-photo-preview]").src=photoUrl; status("");
    },{signal});
    const nicknameStatus=q("[data-nickname-status]");
    function checkNickname() {
      nicknameStatus.textContent=fields.nickname.value && fields.nickname.validity.valid ? "Formato válido para o teste." : "";
    }
    fields.nickname.addEventListener("input",checkNickname,{signal});
    q("[data-random-nickname]").addEventListener("click",()=>{
      fields.nickname.value="Star"+Math.floor(1000+Math.random()*9000);checkNickname();
    },{signal});
  }
  signal.addEventListener("abort",()=>{clearInterval(cooldown);if(photoUrl)URL.revokeObjectURL(photoUrl);},{once:true});
}
