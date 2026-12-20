// Editor pixel art de 32 × 32, sem upload de imagem.
const SIZE = 32;
const COLORS = ['#20242d','#ffffff','#979ca6','#384e83','#49a3d1','#24965f','#eac044','#df6950','#a64f7c','#7449af','#73482f','#efc5a4'];
export function mountEmblem(container, initial, signal, onSave) {
    let pixels = Array.isArray(initial) && initial.length === SIZE*SIZE ? [...initial] : Array(SIZE*SIZE).fill(null);
    const past = [], future = [];
    let color = COLORS[0], tool = 'pencil', mirror = false, drawing = false, previous = null;
    container.innerHTML = '<div class="clan-editor"><canvas width="32" height="32" aria-label="Editor pixel art de 32 por 32" tabindex="0"></canvas><div class="clan-editor-tools"><div class="clan-palette">'+COLORS.map(c=>'<button type="button" data-color="'+c+'" style="background:'+c+'" aria-label="Cor '+c+'" aria-pressed="'+(c===color)+'"></button>').join('')+'<input type="color" value="'+color+'" aria-label="Outra cor"></div><div class="clan-actions">'+[['pencil','Lápis'],['erase','Borracha'],['fill','Preencher'],['mirror','Espelhar'],['undo','Desfazer'],['redo','Refazer'],['clear','Limpar'],['template','Modelo']].map(([id,name])=>'<button type="button" data-tool="'+id+'">'+name+'</button>').join('')+'</div><button class="clan-primary" type="button" data-save-emblem>Salvar emblema</button></div></div>';
    const canvas = container.querySelector('canvas'), ctx = canvas.getContext('2d');
    function draw() {
        ctx.clearRect(0,0,SIZE,SIZE);
        pixels.forEach((c,i)=>{if(c){ctx.fillStyle=c;ctx.fillRect(i%SIZE,Math.floor(i/SIZE),1,1);}});
        for (const b of container.querySelectorAll('[data-tool]')) {
            const t=b.dataset.tool;
            if (['pencil','erase','fill','mirror'].includes(t)) b.setAttribute('aria-pressed', String(t==='mirror'?mirror:t===tool));
            if(t==='undo') b.disabled=!past.length;
            if(t==='redo') b.disabled=!future.length;
        }
    }
    function snapshot() { past.push([...pixels]); if(past.length>80) past.shift(); future.length=0; }
    function mark(x,y) {
        if (x<0||y<0||x>=SIZE||y>=SIZE) return;
        const c=tool==='erase'?null:color;
        pixels[y*SIZE+x]=c;
        if(mirror) pixels[y*SIZE+SIZE-1-x]=c;
    }
    function fill(x,y) {
        const old=pixels[y*SIZE+x];
        if(old===color)return;
        const stack=[[x,y]];
        while(stack.length) {
            const [a,b]=stack.pop();
            if(a<0||b<0||a>=SIZE||b>=SIZE||pixels[b*SIZE+a]!==old)continue;
            pixels[b*SIZE+a]=color;
            stack.push([a-1,b],[a+1,b],[a,b-1],[a,b+1]);
        }
    }
    function point(event) {
        const r=canvas.getBoundingClientRect();
        return [Math.floor((event.clientX-r.left)/r.width*SIZE),Math.floor((event.clientY-r.top)/r.height*SIZE)];
    }
    function stroke(a,b) {
        const steps=Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]),1);
        for(let i=0;i<=steps;i++)mark(Math.round(a[0]+(b[0]-a[0])*i/steps),Math.round(a[1]+(b[1]-a[1])*i/steps));
    }
    canvas.addEventListener('pointerdown',event=>{
        if(event.button!==0)return;
        event.preventDefault(); const p=point(event);
        if(p.some(v=>v<0||v>=SIZE))return;
        snapshot(); canvas.setPointerCapture(event.pointerId); drawing=true;previous=p;
        if(tool==='fill'){fill(...p);drawing=false;}else mark(...p);
        draw();
    },{signal});
    canvas.addEventListener('pointermove',event=>{
        if(!drawing)return;
        const p=point(event);stroke(previous,p);previous=p;draw();
    },{signal});
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,()=>{drawing=false;previous=null;},{signal});
    let cursor=[15,15];
    canvas.addEventListener('keydown',event=>{
        const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
        if(directions[event.key]){
            event.preventDefault();cursor=cursor.map((v,i)=>Math.max(0,Math.min(31,v+directions[event.key][i])));draw();
            ctx.strokeStyle='#ffffff';ctx.lineWidth=.25;ctx.strokeRect(cursor[0],cursor[1],1,1);
        }else if([' ','Enter'].includes(event.key)){event.preventDefault();snapshot();if(tool==='fill')fill(...cursor);else mark(...cursor);draw();}
    },{signal});
    container.addEventListener('click',event=>{
        const b=event.target.closest('button');if(!b)return;
        if(b.dataset.color){color=b.dataset.color;tool='pencil';container.querySelector('input').value=color;container.querySelectorAll('[data-color]').forEach(c=>c.setAttribute('aria-pressed',String(c===b)));}
        const t=b.dataset.tool;
        if(['pencil','erase','fill'].includes(t))tool=t;
        if(t==='mirror')mirror=!mirror;
        if(t==='undo'&&past.length){future.push([...pixels]);pixels=past.pop();}
        if(t==='redo'&&future.length){past.push([...pixels]);pixels=future.pop();}
        if(t==='clear'){snapshot();pixels.fill(null);}
        if(t==='template'){snapshot();pixels.fill(null);for(let y=7;y<25;y++)for(let x=7;x<25;x++)if(Math.abs(x-15.5)+Math.abs(y-15.5)<12)pixels[y*SIZE+x]=color;}
        if(b.hasAttribute('data-save-emblem')){onSave([...pixels]);return;}
        draw();
    },{signal});
    container.querySelector('input').addEventListener('input',event=>{color=event.target.value;tool='pencil';container.querySelectorAll('[data-color]').forEach(c=>c.setAttribute('aria-pressed',String(c.dataset.color===color)));draw();},{signal});
    draw();
}
export function emblemURL(pixels) {
    if(!Array.isArray(pixels)||pixels.length!==1024||!pixels.some(Boolean))return '';
    const canvas=document.createElement('canvas');canvas.width=canvas.height=32;
    const ctx=canvas.getContext('2d');
    pixels.forEach((c,i)=>{if(/^#[0-9a-f]{6}$/i.test(c||'')){ctx.fillStyle=c;ctx.fillRect(i%32,Math.floor(i/32),1,1);}});
    return canvas.toDataURL('image/png');
}
