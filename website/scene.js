/* MulchWise — 3D Soil and Plant Visualization.
   Illustrative visualization, not a scientific simulation. */

(() => {
'use strict';

const cv = document.getElementById('scene');
if (!cv) return;

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const compact =
    matchMedia('(max-width: 800px)').matches ||
    matchMedia('(pointer: coarse)').matches;

cv.setAttribute('role', 'img');
cv.setAttribute(
    'aria-label',
    'Illustrative soil layers, plant growth and mulch fragments.'
);

function fallback(message) {
    cv.style.visibility = 'hidden';
    cv.setAttribute('aria-label', message);
    console.warn(message);
}

let gl;

try {
    gl = cv.getContext('webgl', {
        antialias: !compact,
        alpha: false
    });
} catch (error) {
    fallback('3D visualization unavailable.');
    return;
}

if (!gl) {
    fallback('3D visualization unavailable.');
    return;
}

try {

const sh = (t, s) => {
    const o = gl.createShader(t);
    gl.shaderSource(o, s);
    gl.compileShader(o);

    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(o));
    }

    return o;
};

const P = gl.createProgram();

gl.attachShader(P, sh(gl.VERTEX_SHADER, `
attribute vec3 p,n,c;
uniform mat4 V,M;
uniform float ps;
varying vec3 N,C,W;

void main(){
    vec4 w=M*vec4(p,1.);
    W=w.xyz;
    N=mat3(M)*n;
    C=c;
    gl_Position=V*w;
    gl_PointSize=ps/gl_Position.w;
}
`));

gl.attachShader(P, sh(gl.FRAGMENT_SHADER, `
precision mediump float;
varying vec3 N,C,W;
uniform vec3 eye,tint;
uniform float al,glow,pt;

void main(){
    float a=al;
    vec3 col=C*tint;

    if(pt>0.){
        float d=length(gl_PointCoord-.5);
        if(d>.5)discard;
        a*=1.-d*2.;
    }else{
        vec3 n=normalize(N);
        vec3 v=normalize(eye-W);
        vec3 l=normalize(vec3(.5,.8,.35));

        if(dot(n,v)<0.)n=-n;

        float df=max(dot(n,l),0.);
        float sp=pow(max(dot(n,normalize(l+v)),0.),40.);
        float rim=pow(1.-max(dot(n,v),0.),3.);
        float back=max(dot(-n,l),0.);

        col*=mix(
            vec3(.16,.2,.3),
            vec3(.6,.5,.4),
            n.y*.5+.5
        )+df*vec3(1.25,1.08,.85)
        +back*vec3(.35,.5,.05)+glow;

        col+=sp*.35+rim*vec3(.15,.55,.6)*.6;
        col*=.55+.45*smoothstep(0.,4.,W.y+2.5);
    }

    float f=1.-exp(-pow(length(eye-W)*.028,2.));

    col=mix(
        col/(col*.25+.85),
        vec3(.024,.078,.06),
        f
    );

    gl_FragColor=vec4(col,a);
}
`));

gl.linkProgram(P);

if (!gl.getProgramParameter(P, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(P));
}

gl.useProgram(P);

const U = {};

['V','M','ps','eye','tint','al','glow','pt']
.forEach(k => U[k] = gl.getUniformLocation(P,k));

const A = ['p','n','c'].map(
    k => gl.getAttribLocation(P,k)
);

A.forEach(a => gl.enableVertexAttribArray(a));


// Deterministic random generation

let seed = 2026;

const random = () => {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
};

const rnd = (a,b) => a+random()*(b-a);
const clamp = x => Math.max(0,Math.min(1,x));

const add = (a,b) => a.map((v,i)=>v+b[i]);
const sub = (a,b) => a.map((v,i)=>v-b[i]);
const mul = (a,s) => a.map(v=>v*s);

const dot = (a,b) =>
    a[0]*b[0]+a[1]*b[1]+a[2]*b[2];

const norm = a =>
    mul(a,1/(Math.hypot(...a)||1));

const cross = (a,b) => [
    a[1]*b[2]-a[2]*b[1],
    a[2]*b[0]-a[0]*b[2],
    a[0]*b[1]-a[1]*b[0]
];


// Generate mesh geometry

function mesh(nu,nv,f) {

    const d = [];
    const ix = [];

    for(let i=0;i<=nu;i++) {
        for(let j=0;j<=nv;j++) {

            const u=i/nu;
            const v=j/nv;
            const [p,c]=f(u,v);

            const e=.002;
            const u2=u<.5?u+e:u-e;
            const v2=v<.5?v+e:v-e;

            let n=norm(cross(
                sub(f(u2,v)[0],p),
                sub(f(u,v2)[0],p)
            ));

            if((u<.5)!=(v<.5)) {
                n=mul(n,-1);
            }

            d.push(...p,...n,...c);
        }
    }

    for(let i=0;i<nu;i++) {
        for(let j=0;j<nv;j++) {
            const a=i*(nv+1)+j;
            const b=a+nv+1;

            ix.push(a,b,a+1,b,b+1,a+1);
        }
    }

    const vb=gl.createBuffer();
    const eb=gl.createBuffer();

    gl.bindBuffer(gl.ARRAY_BUFFER,vb);
    gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array(d),
        gl.STATIC_DRAW
    );

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,eb);
    gl.bufferData(
        gl.ELEMENT_ARRAY_BUFFER,
        new Uint16Array(ix),
        gl.STATIC_DRAW
    );

    return {
        vb,
        eb,
        n:ix.length,
        per:nv*6,
        vertices:d,
        indices:ix
    };
}

function bind(vb) {
    gl.bindBuffer(gl.ARRAY_BUFFER,vb);

    A.forEach((a,i)=>
        gl.vertexAttribPointer(
            a,3,gl.FLOAT,false,36,i*12
        )
    );
}

function model(t=[0,0,0],r=[0,0,0],s=1) {

    const [x,y,z]=r;

    const a=Math.cos(x);
    const b=Math.sin(x);
    const c=Math.cos(y);
    const d=Math.sin(y);
    const e=Math.cos(z);
    const f=Math.sin(z);

    return [
        (c*e+d*b*f)*s,
        a*f*s,
        (-d*e+c*b*f)*s,0,

        (-c*f+d*b*e)*s,
        a*e*s,
        (d*f+c*b*e)*s,0,

        d*a*s,
        -b*s,
        c*a*s,0,

        ...t,1
    ];
}

function draw(
    m,M,
    {al=1,glow=0,tint=[1,1,1],n=m.n}={}
) {

    bind(m.vb);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.eb);
    gl.uniformMatrix4fv(U.M,false,M);
    gl.uniform1f(U.al,al);
    gl.uniform1f(U.glow,glow);
    gl.uniform3fv(U.tint,tint);
    gl.uniform1f(U.pt,0);

    gl.drawElements(
        gl.TRIANGLES,n,gl.UNSIGNED_SHORT,0
    );
}

const TAU=Math.PI*2;


// Plant leaf geometry

const leaf=mesh(14,8,(u,v)=>{

    const s=v*2-1;
    const w=Math.sin(Math.PI*Math.pow(u,.8))*.42;
    const x=s*w;

    const vein=
        Math.abs(s)<.05 ||
        Math.abs((u*6-Math.abs(s)*1.6)%1)<.12;

    return [
        [
            x,
            Math.abs(x)*.45-u*u*.3+
                Math.sin(u*14)*s*s*.02,
            u*1.15
        ],
        vein
            ? [.72,.9,.34]
            : [.14+u*.26,.42+u*.28,.07]
    ];
});


// Fruit and fragment geometry

const ball=mesh(20,24,(u,v)=>{

    const a=u*Math.PI;
    const b=v*TAU;

    return [
        [
            Math.sin(a)*Math.cos(b),
            Math.cos(a)*.92,
            Math.sin(a)*Math.sin(b)
        ],
        [.9,.13,.07]
    ];
});


// Soil layer visualization

const soil=mesh(14,90,(u,v)=>{

    const a=v*TAU;
    const y=-u*2.8;

    const c=u<.3
        ? [.27,.15,.07]
        : u<.65
        ? [.4,.23,.11]
        : [.55,.36,.18];

    const k=rnd(.75,1.2);
    const r=5-u*u*.9;

    return [
        [
            Math.cos(a)*r,
            y,
            Math.sin(a)*r
        ],
        mul(c,k)
    ];
});

const disk=(r0,r1,y,col,j)=>
    mesh(30,90,(u,v)=>{

        const r=r0+(r1-r0)*u;
        const a=v*TAU;

        return [
            [
                Math.cos(a)*r,
                y+Math.sin(r*7+a*9)*j,
                Math.sin(a)*r
            ],
            col(u,v)
        ];
    });

const top=disk(
    0,5,0,
    ()=>mul([.25,.14,.07],rnd(.6,1.35)),
    .025
);

const film=disk(
    .55,4.8,.1,
    ()=>[.6,.82,1],
    .035
);


// Grass geometry

const blade=mesh(4,2,(u,v)=>[
    [
        (v-.5)*.09*(1-u),
        u*.6,
        u*u*.2
    ],
    [.12+u*.25,.35+u*.35,.08]
]);

const grass=[
    ...Array(compact?120:360)
].map(()=>{

    const a=rnd(0,TAU);
    const r=rnd(1.3,4.9);

    return model(
        [Math.cos(a)*r,0,Math.sin(a)*r],
        [0,rnd(0,TAU),0],
        rnd(.4,1.2)
    );
});


// Batch static geometry for better performance

function batch(mesh,transforms) {

    const vertices=[];
    const indices=[];

    for(const m of transforms) {

        const offset=vertices.length/9;

        for(let i=0;i<mesh.vertices.length;i+=9) {

            const [
                x,y,z,nx,ny,nz,r,g,b
            ]=mesh.vertices.slice(i,i+9);

            const p=[
                m[0]*x+m[4]*y+m[8]*z+m[12],
                m[1]*x+m[5]*y+m[9]*z+m[13],
                m[2]*x+m[6]*y+m[10]*z+m[14]
            ];

            const n=norm([
                m[0]*nx+m[4]*ny+m[8]*nz,
                m[1]*nx+m[5]*ny+m[9]*nz,
                m[2]*nx+m[6]*ny+m[10]*nz
            ]);

            vertices.push(...p,...n,r,g,b);
        }

        for(const i of mesh.indices) {
            indices.push(offset+i);
        }
    }

    if(vertices.length/9>65535) {
        throw new Error('Mesh exceeds index limit');
    }

    const vb=gl.createBuffer();
    const eb=gl.createBuffer();

    gl.bindBuffer(gl.ARRAY_BUFFER,vb);

    gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array(vertices),
        gl.STATIC_DRAW
    );

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,eb);

    gl.bufferData(
        gl.ELEMENT_ARRAY_BUFFER,
        new Uint16Array(indices),
        gl.STATIC_DRAW
    );

    return {vb,eb,n:indices.length};
}

const grassBatch=batch(blade,grass);


// Plant growth and branches

const bez=(a,b,c,t)=>
    add(
        add(
            mul(a,(1-t)**2),
            mul(b,2*t*(1-t))
        ),
        mul(c,t*t)
    );

const limbs=[];
const leaves=[];
const ends=[];

function limb(a,b,c,rad,start,dur,n) {

    limbs.push({
        start,
        dur,

        m:mesh(40,10,(u,v)=>{

            const p=bez(a,b,c,u);

            const d=norm(
                sub(bez(a,b,c,u+.01),p)
            );

            const s=norm(cross(d,[0,0,1]));
            const q=cross(d,s);

            const r=rad*(1-.8*u);
            const an=v*TAU;

            return [
                add(
                    p,
                    add(
                        mul(s,Math.cos(an)*r),
                        mul(q,Math.sin(an)*r)
                    )
                ),
                [.25,.38,.12]
            ];
        })
    });

    for(let i=0;i<n;i++) {

        const u=rnd(.3,1);

        leaves.push({
            at:bez(a,b,c,u),
            start:start+dur*u,

            r:[
                rnd(-.5,.5),
                rnd(0,TAU),
                rnd(-.4,.4)
            ],

            s:rnd(.45,1)
        });
    }
}

const T0=[0,0,0];
const T1=[.6,3,.2];
const T2=[0,5.8,0];

limb(T0,T1,T2,.26,0,.55,compact?14:28);

for(let i=0;i<(compact?7:11);i++) {

    const u=.25+i*.065;
    const o=bez(T0,T1,T2,u);
    const a=i*2.4;
    const l=2.7-i*.13;

    const e=add(o,[
        Math.cos(a)*l,
        rnd(.6,1.4),
        Math.sin(a)*l
    ]);

    ends.push(e);

    limb(
        o,
        add(mul(add(o,e),.5),[0,.8,0]),
        e,.11,u*.55,.3,
        compact?10:20
    );
}


// Environmental particles

const fall=[
    ...Array(compact?12:35)
].map(()=>[
    rnd(-6,6),
    rnd(0,9),
    rnd(-5,5),
    rnd(.4,1),
    rnd(0,7)
]);

const bits=[
    ...Array(compact?45:100)
].map(()=>[
    rnd(0,TAU),
    rnd(.6,5.05),
    rnd(.1,2.6),
    rnd(.5,1.2)
]);

function dots(n,col,f) {

    const d=new Float32Array(n*9);

    for(let i=0;i<n;i++) {
        d.set([...f(),0,1,0,...col],i*9);
    }

    const vb=gl.createBuffer();

    gl.bindBuffer(gl.ARRAY_BUFFER,vb);
    gl.bufferData(
        gl.ARRAY_BUFFER,d,gl.STATIC_DRAW
    );

    return {vb,n};
}

const rain=dots(
    compact?120:350,
    [.45,.8,1],
    ()=>[rnd(-7,7),rnd(0,11),rnd(-7,7)]
);

const pollen=dots(
    compact?40:100,
    [.8,1,.4],
    ()=>[rnd(-8,8),rnd(.3,9),rnd(-8,8)]
);

function points(d,M,size) {

    bind(d.vb);

    gl.uniformMatrix4fv(U.M,false,M);
    gl.uniform1f(U.pt,1);
    gl.uniform1f(U.ps,size);
    gl.uniform1f(U.al,.8);
    gl.uniform3fv(U.tint,[1,1,1]);

    gl.drawArrays(gl.POINTS,0,d.n);
}


// Animation performance management

let mx=0;
let cameraYaw = 0;
let cameraPitch = 0;
let cameraZoom = 1;
let dragging = false;
let pointerX = 0;
let pointerY = 0;
let my=0;
let sp=0;
let elapsed=0;
let last=null;
let lastDraw=-Infinity;
let raf=0;
let lost=false;

const frameInterval=1000/(compact?24:30);

addEventListener('pointermove',e=>{

    if(!motion.matches&&!compact) {
        mx=e.clientX/innerWidth-.5;
        my=e.clientY/innerHeight-.5;
    }
});

function stop() {

    if(raf) cancelAnimationFrame(raf);

    raf=0;
    last=null;
    lastDraw=-Infinity;
}

function schedule() {

    if(!raf&&!lost&&!document.hidden) {
        raf=requestAnimationFrame(frame);
    }
}

document.addEventListener(
    'visibilitychange',()=>{

        if(document.hidden) {
            stop();
        }else{
            schedule();
        }
    }
);

addEventListener('resize',schedule);

motion.addEventListener('change',()=>{

    stop();
    schedule();
});

cv.addEventListener('webglcontextlost',event=>{

    event.preventDefault();

    lost=true;

    stop();

    fallback(
        '3D rendering paused. Dashboard remains usable.'
    );
});

cv.addEventListener('webglcontextrestored',()=>{

    cv.setAttribute(
        'aria-label',
        'Reload the page to restore 3D visualization.'
    );
});


// Main rendering loop

function frame(now) {

    raf=0;

    if(lost||document.hidden) return;

    if(
        !motion.matches &&
        now-lastDraw<frameInterval-1
    ) {
        schedule();
        return;
    }

    if(last!==null) {
        elapsed+=Math.min((now-last)/1000,.1);
    }

    last=now;
    lastDraw=now;

    const t=motion.matches?3:elapsed;

    const dpr=Math.min(
        devicePixelRatio,
        compact?1.25:1.75
    );

    const W=Math.max(1,cv.clientWidth);
    const H=Math.max(1,cv.clientHeight);

    const width=Math.max(1,Math.round(W*dpr));
    const height=Math.max(1,Math.round(H*dpr));

    if(cv.width!==width||cv.height!==height) {
        cv.width=width;
        cv.height=height;
    }

    gl.viewport(0,0,cv.width,cv.height);

    gl.clearColor(.024,.078,.06,1);

    gl.clear(
        gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT
    );

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);

    gl.blendFunc(
        gl.SRC_ALPHA,
        gl.ONE_MINUS_SRC_ALPHA
    );

    gl.depthMask(true);

    if(motion.matches) {
        sp=.65;
        mx=0;
        my=0;
    }else{

        sp+=(
            clamp(
                scrollY/Math.max(
                    1,document.body.scrollHeight-H
                )
            )-sp
        )*.07;
    }

    const grow=
        Math.min(.42,t*.11)+clamp(sp*2.4)*.65;

    const br=clamp((sp-.45)*3.5);

const an=.5+sp*5+mx*.5+cameraYaw;
    const d=
((W>800?16:27)-Math.sin(sp*Math.PI)*3)/cameraZoom;
    const eye=[
    Math.sin(an)*d,
    5.5+Math.sin(sp*6)*1.8-my*2+cameraPitch*8,
    Math.cos(an)*d
];
    const z=norm(sub(eye,[0,2.4-br,0]));
    const x=norm(cross([0,1,0],z));
    const y=cross(z,x);

    const f=2.6;
    const as=W/H;
    const off=W>800?.42:0;

    const V=[];

    for(let i=0;i<4;i++) {

        const r=i<3
            ? [x[i],y[i],z[i],0]
            : [
                -dot(x,eye),
                -dot(y,eye),
                -dot(z,eye),
                1
            ];

        V.push(
            r[0]*f/as-r[2]*off,
            r[1]*f,
            -r[2]*1.002-r[3]*.2,
            -r[2]
        );
    }

    gl.uniformMatrix4fv(U.V,false,V);
    gl.uniform3fv(U.eye,eye);

    const I=model();

    draw(soil,I);
    draw(top,I);
    draw(grassBatch,I);


    // Render plant growth

    limbs.forEach(l=>{

        const k=Math.floor(
            clamp((grow-l.start)/l.dur)*40
        );

        if(k) {
            draw(l.m,I,{n:k*l.m.per});
        }
    });

    leaves.forEach((l,i)=>{

        const k=clamp((grow-l.start)*7);

        if(k) {

            draw(
                leaf,

                model(
                    l.at,

                    add(l.r,[
                        Math.sin(t*1.7+i)*.1,
                        0,0
                    ]),

                    k*l.s
                )
            );
        }
    });

    ends.forEach((e,i)=>{

        const k=clamp((grow-.85-i*.008)*9);

        if(k) {

            draw(
                ball,

                model(
                    add(e,[0,-.2,0]),
                    [0,0,0],
                    k*.24
                ),

                {glow:.15}
            );
        }
    });


    // Falling leaf animation

    if(!motion.matches&&sp>.03) {

        fall.forEach(([px,py,pz,v,o])=>{

            const h=((py-t*v)%9+9)%9;

            draw(
                leaf,

                model(
                    [px+Math.sin(t+o),h,pz],
                    [t*v*2+o,t*.7,o],
                    .32
                ),

                {tint:[3,1.25,.4]}
            );
        });
    }


    // Plastic residue visualization

    bits.forEach(([a,r,dp,s],i)=>{

        if(br) {

            const y=.12-br*dp;

            const depth=clamp(-y/2.8);

            const radius=i%3===0
                ? 5-depth*depth*.9+.035
                : r;

            draw(
                ball,

                model(
                    [
                        Math.cos(a)*radius,
                        y,
                        Math.sin(a)*radius
                    ],

                    [a,dp,0],
                    .075*s*br
                ),

                {
                    glow:.8,
                    tint:[1.1,3,3]
                }
            );
        }
    });

    gl.depthMask(false);

    if(br<1) {
        draw(film,I,{
            al:.34*(1-br),
            glow:.2
        });
    }

    gl.blendFunc(gl.SRC_ALPHA,gl.ONE);


    // Rain and pollen animation

    if(!motion.matches) {

        points(
            rain,
            model([0,-((t*7)%11),0]),
            110*dpr
        );

        points(
            rain,
            model([0,11-((t*7)%11),0]),
            110*dpr
        );

        points(
            pollen,

            model(
                [0,Math.sin(t*.5)*.3,0],
                [0,t*.04,0]
            ),

            190*dpr
        );
    }

    if(!motion.matches) {
        schedule();
    }
}
// Interactive camera controls
cv.style.touchAction = 'none';

cv.addEventListener('pointerdown', e => {
    dragging = true;
    pointerX = e.clientX;
    pointerY = e.clientY;
    cv.setPointerCapture(e.pointerId);
});

cv.addEventListener('pointermove', e => {
    if (!dragging) return;

    cameraYaw += (e.clientX - pointerX) * 0.008;
    cameraPitch += (e.clientY - pointerY) * 0.008;

    cameraPitch = Math.max(-0.7, Math.min(0.7, cameraPitch));

    pointerX = e.clientX;
    pointerY = e.clientY;
});

cv.addEventListener('pointerup', () => dragging = false);
cv.addEventListener('pointercancel', () => dragging = false);

cv.addEventListener('wheel', e => {
    e.preventDefault();
    cameraZoom = Math.max(0.65, Math.min(2.5,
        cameraZoom - e.deltaY * 0.001
    ));
}, { passive: false });

window.addEventListener('keydown', e => {
    if (e.key.toLowerCase() === 'r') {
        cameraYaw = 0;
        cameraPitch = 0;
        cameraZoom = 1;
    }
});
schedule();

} catch(error) {

    fallback(
        '3D visualization could not start. Dashboard remains usable.'
    );

    console.error(error);
}

})();