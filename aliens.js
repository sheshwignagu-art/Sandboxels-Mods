// Aliens V0.2 - SandLab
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
        ["alien_verde",cabeca,corpo].includes(p.element);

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
})();
