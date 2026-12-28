// Aliens V0.3.1 - SandLab
(() => {
    const alcance = 35;
    const recarga = 45;
    const calor = 3500;
    const cabeca = "alien_verde_cabeca";
    const corpo = "alien_verde_corpo";
    const raio = "alien_raio_plasma";

    const livre = (x,y) =>
        !outOfBounds(x,y) && isEmpty(x,y);

    const ler = (x,y) =>
        outOfBounds(x,y) ? null : pixelMap[x][y];

    const aliado = p =>
        ["alien_verde",cabeca,corpo].includes(p.element) || !!elements[p.element]?.sandLabAlien;

    elements.alien_verde = {
        name:"Alien",
        category:"aliens",
        color:["#a6ff54","#47bc46"],
        state:"solid",
        density:1080,
        temp:37,
        maxSize:1,
        singleColor:true,

        tick(p) {
            const {x,y} = p;

            if (livre(x,y+1)) {
                createPixel(corpo,x,y+1);
                changePixel(p,cabeca);
            } else if (livre(x,y-1)) {
                createPixel(cabeca,x,y-1);
                changePixel(p,corpo);
            } else {
                deletePixel(x,y);
            }
        }
    };

    const tecido = {
        category:"aliens",
        hidden:true,
        state:"solid",
        density:1080,
        temp:37,
        tempHigh:100,
        stateHigh:"slime",
        tempLow:-25,
        stateLow:"slime",
        breakInto:"slime",
        conduct:0.05
    };

    elements[cabeca] = {
        ...tecido,
        name:"Alien Head",
        color:["#b0ff59","#94ed45"],

        tick(p) {
            doDefaults(p);

            if (p.del || p.element !== cabeca) return;

            if (p.dead || ler(p.x,p.y+1)?.element !== corpo) {
                changePixel(p,"slime",false);
            }
        }
    };

    function impacto(p) {
        if (aliado(p) || p.element === raio) return;

        p.temp = Math.max(p.temp,calor);
        pixelTempCheck(p);
    }

    function mirar(x,y,dir) {
        for (let i=1;i<=alcance;i++) {
            const nx=x+i*dir;

            if (outOfBounds(nx,y)) break;

            const alvo=ler(nx,y);

            if (!alvo) continue;

            if (!["head","body","human"].includes(alvo.element)
                || alvo.dead) break;

            if (i===1) {
                impacto(alvo);
            } else {
                createPixel(raio,x+dir,y);
                const r=ler(x+dir,y);

                if (r?.element !== raio) return false;

                r.dir=dir;
                r.restante=alcance-1;
            }

            return true;
        }

        return false;
    }

    elements[corpo] = {
        ...tecido,
        name:"Alien Body",
        color:["#34a83c","#4bb634"],

        tick(p) {
            doDefaults(p);

            if (p.del || p.element !== corpo) return;

            const {x,y}=p;
            const h=ler(x,y-1);

            if (p.dead || h?.element !== cabeca) {
                return changePixel(p,"slime",false);
            }

            if (livre(x,y+1)) {
                movePixel(p,x,y+1);
                movePixel(h,x,y);
                return;
            }

            if (!p.dir) {
                p.dir=Math.random()<0.5 ? -1 : 1;
            }

            if (pixelTicks >= (p.proximoTiro || 0)) {
                for (const d of [p.dir,-p.dir]) {
                    if (mirar(x,y-1,d) || mirar(x,y,d)) {
                        p.dir=d;
                        p.proximoTiro=pixelTicks+recarga;
                        return;
                    }
                }
            }

            if (Math.random()>=0.12) return;

            const nx=x+p.dir;
            const ny=livre(nx,y) ? y : y-1;

            if (livre(nx,ny) && livre(nx,ny-1)) {
                movePixel(h,nx,ny-1);
                movePixel(p,nx,ny);
            } else {
                p.dir*=-1;
            }

            if (Math.random()<0.06) p.dir*=-1;
        }
    };

    elements.alien_brilho = {
        color:"#5deaff",
        hidden:true,
        category:"aliens",
        state:"gas",
        density:0.01,

        tick(p) {
            deletePixel(p.x,p.y);
        }
    };

    elements[raio] = {
        color:"#eeffff",
        hidden:true,
        category:"aliens",
        state:"gas",
        density:0.01,
        glow:true,
        insulate:true,

        tick(p) {
            if (!p.dir || !p.restante) {
                return deletePixel(p.x,p.y);
            }

            for (let i=0;i<4;i++) {
                const {x,y}=p;
                const nx=x+p.dir;

                if (outOfBounds(nx,y)) {
                    return deletePixel(x,y);
                }

                const alvo=ler(nx,y);

                if (alvo) {
                    impacto(alvo);
                    return deletePixel(x,y);
                }

                movePixel(p,nx,y);

                if (livre(x,y)) {
                    createPixel("alien_brilho",x,y);
                }

                if (--p.restante<=0) {
                    return deletePixel(p.x,p.y);
                }
            }
        }
    };

    // Multicastas: cada criatura tem um controlador no canto superior esquerdo.
    // Os demais pixels carregam um ID e um deslocamento, sem referências circulares.
    const castas = [
        { id:"alien_larva", name:"Alien Larva", w:1,h:1, colors:["#b5ff69"],
          density:850, speed:.28, action:"larva", desc:"Larva móvel de um pixel. Amadurece em um Alien." },
        { id:"alien_parasite", name:"Alien Parasite", w:1,h:1, colors:["#9d54c9"],
          density:900, speed:.45, action:"infect", range:18, cooldown:20, desc:"Infecta humanos inteiros por contato." },
        { id:"alien_infected_human", name:"Infected Human", w:1,h:2, colors:["#91ad56","#537737"],
          density:1100, speed:.18, action:"infect", range:18, cooldown:55, desc:"Humano infectado que espalha a infecção por contato." },
        { id:"alien_tall", name:"Tall Alien", w:1,h:4, colors:["#c2ff70","#68c73b","#3f9a35","#336931"],
          density:1130, speed:.15, action:"plasma", range:52, cooldown:28, desc:"Alien de 1 x 4 pixels. Dispara plasma de longo alcance." },
        { id:"alien_brute", name:"Alien Brute", w:2,h:3, colors:["#82b93e","#518231","#3b692d"],
          density:1650, speed:.10, action:"brute", range:23, cooldown:32, tempHigh:160, tempLow:-45, hardness:.68, desc:"Brutamonte de 2 x 3 pixels. Resistente, persegue e esmaga humanos de perto." },
        { id:"alien_queen", name:"Alien Queen", w:3,h:3, colors:["#d9fd82","#8bb83e","#567a34"],
          density:1500, speed:.055, action:"queen", range:40, cooldown:80, tempHigh:130, hardness:.35, desc:"Rainha de 3 x 3 pixels. Produz larvas e parasitas. Defende-se com plasma." }
    ];
    const porId = Object.fromEntries(castas.map(c=>[c.id,c]));
    let slSeq = 0;
    function ident(c){ return c.id+"_root"; }
    function pele(c){ return c.id+"_part"; }
    function novaId(p){ return "sl:"+pixelTicks+":"+p.x+":"+p.y+":"+ (++slSeq)+":"+Math.random().toString(36).slice(2,9); }
    function marcar(p,c,id,dx,dy){
        p.slId=id; p.slDx=dx; p.slDy=dy;
        p.color=pixelColorPick(p,c.colors[Math.min(dy,c.colors.length-1)]);
    }
    function pertence(p,r,c){
        return !!p && p.slId===r.slId && (p.element===ident(c)||p.element===pele(c));
    }
    function pegarCorpo(r,c){
        const partes=[];
        for(let dy=0;dy<c.h;dy++) for(let dx=0;dx<c.w;dx++){
            const p=ler(r.x+dx,r.y+dy);
            if(!pertence(p,r,c)||p.slDx!==dx||p.slDy!==dy||p.dead) return null;
            partes.push(p);
        }
        return partes;
    }
    function podeMover(r,c,dx,dy){
        for(let j=0;j<c.h;j++) for(let i=0;i<c.w;i++){
            const x=r.x+i+dx,y=r.y+j+dy;
            if(!livre(x,y)&&!pertence(ler(x,y),r,c)) return false;
        }
        return true;
    }
    function moverGrupo(partes,dx,dy){
        // Ordenar na direção do deslocamento libera as células sobrepostas.
        partes.sort((a,b)=>(b.x-a.x)*dx+(b.y-a.y)*dy);
        for(const p of partes) movePixel(p,p.x+dx,p.y+dy);
    }
    function virarSlime(p){ if(p&&!p.del) changePixel(p,"slime",false); }
    function morrerGrupo(r,c){
        const x=r.x,y=r.y,id=r.slId;
        for(let dy=0;dy<c.h;dy++) for(let dx=0;dx<c.w;dx++){
            const p=ler(x+dx,y+dy);
            if(p&&p.slId===id&&(p.element===ident(c)||p.element===pele(c))) virarSlime(p);
        }
    }
    function iniciar(r,c){
        const x=r.x,y=r.y,id=novaId(r),feitas=[];
        changePixel(r,ident(c)); marcar(r,c,id,0,0);
        r.slBirth=pixelTicks; r.slDir=Math.random()<.5?-1:1;
        for(let dy=0;dy<c.h;dy++) for(let dx=0;dx<c.w;dx++){
            if(!dx&&!dy) continue;
            createPixel(pele(c),x+dx,y+dy);
            const p=ler(x+dx,y+dy);
            if(!p||p.element!==pele(c)){
                for(const feita of feitas) virarSlime(feita);
                virarSlime(r); return false;
            }
            marcar(p,c,id,dx,dy); feitas.push(p);
        }
        return true;
    }
    function spawnCasta(p,c){
        const x=p.x,y=p.y;
        // Tenta usar o clique como topo; perto do chão tenta outras ancoragens.
        for(let dy=0;dy<c.h;dy++) for(let dx=0;dx<c.w;dx++){
            const ax=x-dx,ay=y-dy;
            let ok=true;
            for(let j=0;j<c.h;j++) for(let i=0;i<c.w;i++){
                const tx=ax+i,ty=ay+j;
                if((tx!==x||ty!==y)&&!livre(tx,ty)) ok=false;
            }
            if(!ok) continue;
            if(dx||dy) movePixel(p,ax,ay);
            iniciar(p,c); return;
        }
        // Aguarda espaço livre sem apagar o pixel colocado pelo jogador.
    }
    const humano=p=>p&&!p.dead&&["head","body","human"].includes(p.element);
    function alvoVisivel(r,c,range){
        let melhor=null;
        for(const d of [r.slDir||1,-(r.slDir||1)]){
            for(let dy=0;dy<c.h;dy++){
                const y=r.y+dy,base=d>0?r.x+c.w-1:r.x;
                for(let n=1;n<=range;n++){
                    const x=base+n*d;
                    if(outOfBounds(x,y)) break;
                    const p=ler(x,y);
                    if(!p) continue;
                    if(humano(p)&&(!melhor||n<melhor.n)) melhor={p,n,d,base,y};
                    break;
                }
            }
        }
        return melhor;
    }
    function disparar(alvo,range){
        if(alvo.n===1){ impacto(alvo.p); return true; }
        const x=alvo.base+alvo.d,y=alvo.y;
        if(!livre(x,y)) return false;
        createPixel(raio,x,y);
        const p=ler(x,y);
        if(!p||p.element!==raio) return false;
        p.dir=alvo.d; p.restante=range-1; return true;
    }
    function infectar(p){
        if(!humano(p)||p.element==="human") return false;
        const h=p.element==="head"?p:ler(p.x,p.y-1);
        const b=p.element==="body"?p:ler(p.x,p.y+1);
        if(!humano(h)||!humano(b)||h.element!=="head"||b.element!=="body") return false;
        const c=porId.alien_infected_human,id=novaId(h);
        changePixel(h,ident(c)); marcar(h,c,id,0,0); h.dead=false; h.slBirth=pixelTicks; h.slDir=Math.random()<.5?-1:1;
        changePixel(b,pele(c)); marcar(b,c,id,0,1); b.dead=false;
        return true;
    }
    function vizinhos(r,c){
        const result=[];
        for(let j=0;j<c.h;j++){
            result.push(ler(r.x-1,r.y+j),ler(r.x+c.w,r.y+j));
        }
        for(let i=0;i<c.w;i++){
            result.push(ler(r.x+i,r.y-1),ler(r.x+i,r.y+c.h));
        }
        return result.filter(humano);
    }
    function produzir(r,c){
        // Limite de seis descendentes próximos para não inundar o cenário.
        let perto=0;
        for(let dy=-8;dy<=8;dy++) for(let dx=-8;dx<=8;dx++){
            const p=ler(r.x+dx,r.y+dy);
            if(p&&["alien_larva_root","alien_parasite_root","alien_larva","alien_parasite"].includes(p.element)) perto++;
        }
        if(perto>=6) return;
        for(const d of [r.slDir||1,-(r.slDir||1)]){
            const x=d>0?r.x+c.w:r.x-1,y=r.y+c.h-1;
            if(livre(x,y)){
                createPixel(Math.random()<.7?"alien_larva":"alien_parasite",x,y);
                return;
            }
        }
    }
    function tickRaiz(r,c){
        doDefaults(r);
        if(r.del||r.element!==ident(c)) return;
        if(!r.slId){ virarSlime(r); return; }
        const partes=pegarCorpo(r,c);
        if(!partes){ morrerGrupo(r,c); return; }
        if(podeMover(r,c,0,1)){ moverGrupo(partes,0,1); return; }

        const tempo=pixelTicks;
        const pronto=tempo>=(r.slNext||0);
        if(c.action==="larva" && tempo-(r.slBirth??tempo)>=600 &&
            (livre(r.x,r.y+1)||livre(r.x,r.y-1))){
            changePixel(r,"alien_verde"); return;
        }
        const alvo=alvoVisivel(r,c,c.range||0);
        if(alvo) r.slDir=alvo.d;
        if(pronto){
            if(c.action==="infect"){
                for(const p of vizinhos(r,c)){
                    if(infectar(p)){
                        r.slNext=tempo+c.cooldown;
                        if(c.id==="alien_parasite") deletePixel(r.x,r.y);
                        return;
                    }
                }
            }
            if(c.action==="brute"){
                const p=vizinhos(r,c)[0];
                if(p){
                    changePixel(p,"meat",false);
                    r.slNext=tempo+c.cooldown; return;
                }
            }
            if((c.action==="plasma"||c.action==="queen")&&alvo&&disparar(alvo,c.range)){
                r.slNext=tempo+c.cooldown;
                if(c.action!=="queen") return;
            }
        }
        if(c.action==="queen"&&tempo>=(r.slNextBirth||r.slBirth+240)){
            produzir(r,c); r.slNextBirth=tempo+240;
        }
        if(Math.random()>=c.speed) return;
        const d=r.slDir||1;
        if(podeMover(r,c,d,0)) moverGrupo(partes,d,0);
        else if(podeMover(r,c,d,-1)) moverGrupo(partes,d,-1);
        else r.slDir=-d;
        if(!alvo&&Math.random()<.08) r.slDir=-r.slDir;
    }
    for(const c of castas){
        const fisica={...tecido, density:c.density, tempHigh:c.tempHigh||100,
            tempLow:c.tempLow??-25, hardness:c.hardness||.03,
            sandLabAlien:true, color:c.colors};
        elements[c.id]={
            ...fisica, name:c.name, category:"aliens", hidden:false,
            maxSize:1,singleColor:true,desc:c.desc,
            tick(p){ spawnCasta(p,c); }
        };
        elements[ident(c)]={
            ...fisica,name:c.name+" Controller",
            tick(p){ tickRaiz(p,c); }
        };
        if(c.w*c.h>1) elements[pele(c)]={
            ...fisica,name:c.name+" Body",
            tick(p){
                doDefaults(p);
                if(p.del||p.element!==pele(c)) return;
                const r=ler(p.x-(p.slDx||0),p.y-(p.slDy||0));
                if(p.dead||!r||r.element!==ident(c)||!p.slId||r.slId!==p.slId) virarSlime(p);
            }
        };
    }
    // Oculta as peças mesmo quando o jogo revela elementos descobertos.
    const internos = [cabeca, corpo, raio, "alien_brilho"];
    for (const c of castas) {
        internos.push(ident(c));
        if (c.w*c.h > 1) internos.push(pele(c));
    }
    for (const id of internos) {
        elements[id].hidden = true;
        elements[id].excludeRandom = true;
    }
    if (typeof document !== "undefined") {
        const styleId = "sandlab-alien-menu";
        const style = document.getElementById(styleId) || document.createElement("style");
        style.id = styleId;
        style.textContent = internos.map(id =>
            `#elementButton-${id}, button[element="${id}"], .elementButton[element="${id}"]`
        ).join(",\n") + " { display: none !important; }";
        if (!style.parentNode) (document.head || document.documentElement).appendChild(style);
    }
})();
