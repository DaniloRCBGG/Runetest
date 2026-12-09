import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import type { Tipo } from '../data/types';
import { enquadrar, pecasDoModelo, type Peca } from './modelos';

/* Carregado sob demanda (React.lazy): three.js só baixa quando um holograma aparece. */

export interface Arrasto {
  ativo: boolean;
  angulo: number;
  velocidade: number;
}

const COR_HOLO = new THREE.Color('#e9a49c');
const ALTURA_ALVO = 1.55;

/* ---------- shaders ---------- */

const VERT = /* glsl */ `
  varying vec3 vNormalV;
  varying vec3 vPosV;
  varying float vY;
  void main() {
    vec4 mundo = modelMatrix * vec4(position, 1.0);
    vY = mundo.y;
    vec4 mv = viewMatrix * mundo;
    vPosV = mv.xyz;
    vNormalV = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mv;
  }
`;

// Fresnel (bordas brilham), linhas de varredura, faixa que sobe, tremulação
// e o efeito de "materializar" de baixo para cima (uSurgir).
const FRAG = /* glsl */ `
  uniform vec3 uCor;
  uniform float uTempo;
  uniform float uSurgir;
  uniform float uMovimento;
  varying vec3 vNormalV;
  varying vec3 vPosV;
  varying float vY;
  void main() {
    if (vY > uSurgir) discard;
    vec3 n = normalize(vNormalV);
    vec3 v = normalize(-vPosV);
    float fres = pow(1.0 - abs(dot(n, v)), 2.2);
    float linhas = smoothstep(0.35, 1.0, 0.5 + 0.5 * sin(vY * 150.0 - uTempo * 5.0 * uMovimento)) * 0.16;
    float faixa = exp(-pow((fract(vY * 0.42 - uTempo * 0.22 * uMovimento) - 0.5) * 12.0, 2.0)) * 0.32;
    float borda = smoothstep(0.09, 0.0, uSurgir - vY) * 1.4;
    float tremor = mix(1.0, 0.9 + 0.1 * sin(uTempo * 41.0) * sin(uTempo * 17.0), uMovimento);
    float a = (0.06 + fres * 0.8 + linhas + faixa + borda) * tremor;
    gl_FragColor = vec4(uCor * (0.5 + fres * 0.9 + borda), a);
  }
`;

const FRAG_LINHA = /* glsl */ `
  uniform vec3 uCor;
  uniform float uTempo;
  uniform float uSurgir;
  uniform float uMovimento;
  varying vec3 vNormalV;
  varying vec3 vPosV;
  varying float vY;
  void main() {
    if (vY > uSurgir) discard;
    float tremor = mix(1.0, 0.88 + 0.12 * sin(uTempo * 29.0), uMovimento);
    gl_FragColor = vec4(uCor * 1.25, 0.62 * tremor);
  }
`;

const VERT_CONE = /* glsl */ `
  uniform float uAltura;
  varying float vH;
  void main() {
    vH = position.y / uAltura + 0.5;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const FRAG_CONE = /* glsl */ `
  uniform vec3 uCor;
  varying float vH;
  void main() {
    gl_FragColor = vec4(uCor, pow(1.0 - vH, 2.4) * 0.2);
  }
`;

const VERT_PARTICULA = /* glsl */ `
  uniform float uTempo;
  uniform float uMovimento;
  uniform float uEscalaPx;
  attribute float aVel;
  varying float vH;
  void main() {
    vec3 p = position;
    p.y = mod(p.y + uTempo * aVel * uMovimento, 2.0);
    vH = p.y / 2.0;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = clamp(uEscalaPx * 0.03 / -mv.z, 1.5, 9.0);
    gl_Position = projectionMatrix * mv;
  }
`;
const FRAG_PARTICULA = /* glsl */ `
  uniform vec3 uCor;
  varying float vH;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    gl_FragColor = vec4(uCor, (1.0 - d * 2.0) * (1.0 - vH) * 0.9);
  }
`;

const aditivo = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const;

function geometriaDe(p: Peca): THREE.BufferGeometry {
  switch (p.forma) {
    case 'caixa':
      return new THREE.BoxGeometry(...p.tam);
    case 'cilindro':
      return new THREE.CylinderGeometry(p.raioTopo, p.raioBase, p.altura, p.lados ?? 24);
    case 'esfera':
      return new THREE.SphereGeometry(p.raio, 14, 10);
  }
}

/* ---------- modelo ---------- */

function Modelo({ tipo, mat, matLinha }: { tipo: Tipo; mat: THREE.Material; matLinha: THREE.Material }) {
  const montado = useMemo(() => {
    const pecas = pecasDoModelo(tipo);
    const { escala, deslocamento } = enquadrar(pecas, ALTURA_ALVO);
    const partes = pecas.map((p) => {
      const geo = geometriaDe(p);
      return { geo, arestas: new THREE.EdgesGeometry(geo, 28), pos: p.pos, rot: 'rot' in p ? p.rot : undefined };
    });
    return { escala, deslocamento, partes };
  }, [tipo]);

  useEffect(
    () => () => {
      for (const p of montado.partes) {
        p.geo.dispose();
        p.arestas.dispose();
      }
    },
    [montado],
  );

  return (
    <group scale={montado.escala}>
      <group position={montado.deslocamento as unknown as THREE.Vector3Tuple}>
        {montado.partes.map((p, i) => (
          <group key={i} position={p.pos as unknown as THREE.Vector3Tuple} rotation={(p.rot ?? [0, 0, 0]) as unknown as THREE.Vector3Tuple}>
            <mesh geometry={p.geo} material={mat} />
            <lineSegments geometry={p.arestas} material={matLinha} />
          </group>
        ))}
      </group>
    </group>
  );
}

/* ---------- projetor ---------- */

function Projetor({ movimento }: { movimento: number }) {
  const anel = useRef<THREE.Mesh>(null);
  const { size, viewport } = useThree();

  const { matAnel, matAnelFraco, matCone, matPart, geoPart } = useMemo(() => {
    const matAnel = new THREE.MeshBasicMaterial({ color: COR_HOLO, opacity: 0.85, side: THREE.DoubleSide, ...aditivo });
    const matAnelFraco = new THREE.MeshBasicMaterial({ color: COR_HOLO, opacity: 0.35, side: THREE.DoubleSide, ...aditivo });
    const matCone = new THREE.ShaderMaterial({
      uniforms: { uCor: { value: COR_HOLO }, uAltura: { value: 2.1 } },
      vertexShader: VERT_CONE,
      fragmentShader: FRAG_CONE,
      side: THREE.DoubleSide,
      ...aditivo,
    });
    const n = 90;
    const pos = new Float32Array(n * 3);
    const vel = new Float32Array(n);
    // pseudoaleatório determinístico (mesma "poeira" sempre)
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd()) * 0.85;
      pos.set([Math.cos(a) * r, rnd() * 2, Math.sin(a) * r], i * 3);
      vel[i] = 0.08 + rnd() * 0.22;
    }
    const geoPart = new THREE.BufferGeometry();
    geoPart.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geoPart.setAttribute('aVel', new THREE.BufferAttribute(vel, 1));
    const matPart = new THREE.ShaderMaterial({
      uniforms: { uCor: { value: COR_HOLO }, uTempo: { value: 0 }, uMovimento: { value: 1 }, uEscalaPx: { value: 300 } },
      vertexShader: VERT_PARTICULA,
      fragmentShader: FRAG_PARTICULA,
      ...aditivo,
    });
    return { matAnel, matAnelFraco, matCone, matPart, geoPart };
  }, []);

  useEffect(
    () => () => {
      [matAnel, matAnelFraco, matCone, matPart, geoPart].forEach((o) => o.dispose());
    },
    [matAnel, matAnelFraco, matCone, matPart, geoPart],
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    matPart.uniforms.uTempo.value = t;
    matPart.uniforms.uMovimento.value = movimento;
    matPart.uniforms.uEscalaPx.value = size.height * viewport.dpr;
    if (anel.current) anel.current.rotation.z = -t * 0.6 * movimento;
  });

  return (
    <group>
      <mesh position={[0, -0.05, 0]}>
        <cylinderGeometry args={[1.08, 1.16, 0.1, 64]} />
        <meshBasicMaterial color="#24161a" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} material={matAnel}>
        <ringGeometry args={[0.92, 1.0, 96]} />
      </mesh>
      <mesh ref={anel} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]} material={matAnelFraco}>
        <ringGeometry args={[0.7, 0.75, 96, 1, 0, Math.PI * 1.4]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} material={matAnelFraco}>
        <ringGeometry args={[0.18, 0.2, 64]} />
      </mesh>
      <mesh position={[0, 1.05, 0]} material={matCone}>
        <cylinderGeometry args={[1.05, 0.95, 2.1, 64, 1, true]} />
      </mesh>
      <points geometry={geoPart} material={matPart} />
    </group>
  );
}

/* ---------- cena ---------- */

function Cena({ tipo, chave, arrasto, movimento }: { tipo: Tipo; chave: string; arrasto: MutableRefObject<Arrasto>; movimento: number }) {
  const giro = useRef<THREE.Group>(null);
  const inicio = useRef<number | null>(null);
  const { camera } = useThree();

  const { mat, matLinha } = useMemo(() => {
    const uniforms = () => ({
      uCor: { value: COR_HOLO },
      uTempo: { value: 0 },
      uSurgir: { value: 10 },
      uMovimento: { value: 1 },
    });
    return {
      mat: new THREE.ShaderMaterial({ uniforms: uniforms(), vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, ...aditivo }),
      matLinha: new THREE.ShaderMaterial({ uniforms: uniforms(), vertexShader: VERT, fragmentShader: FRAG_LINHA, ...aditivo }),
    };
  }, []);
  useEffect(() => () => [mat, matLinha].forEach((m) => m.dispose()), [mat, matLinha]);

  useEffect(() => {
    camera.lookAt(0, 0.72, 0);
  }, [camera]);

  // Cada troca de bem "materializa" o holograma de baixo para cima.
  useEffect(() => {
    inicio.current = null;
  }, [tipo, chave]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (inicio.current === null) inicio.current = t;
    const surgir = movimento ? (t - inicio.current) * 2.4 - 0.1 : 10;
    for (const m of [mat, matLinha]) {
      m.uniforms.uTempo.value = t;
      m.uniforms.uSurgir.value = surgir;
      m.uniforms.uMovimento.value = movimento;
    }
    const a = arrasto.current;
    if (!a.ativo) {
      a.angulo += a.velocidade;
      a.velocidade *= 0.94;
      a.angulo += delta * 0.42 * movimento;
    }
    if (giro.current) {
      giro.current.rotation.y = a.angulo;
      giro.current.position.y = 0.07 + Math.sin(t * 1.3) * 0.025 * movimento;
    }
  });

  return (
    <>
      <Projetor movimento={movimento} />
      <group ref={giro}>
        <Modelo tipo={tipo} mat={mat} matLinha={matLinha} />
      </group>
    </>
  );
}

export default function Holograma3D({
  tipo,
  chave,
  ativo,
  movimento,
  arrasto,
}: {
  tipo: Tipo;
  chave: string;
  ativo: boolean;
  movimento: number;
  arrasto: MutableRefObject<Arrasto>;
}) {
  return (
    <Canvas
      className="holo-canvas"
      frameloop={ativo ? 'always' : 'never'}
      dpr={[1, 1.75]}
      camera={{ position: [2.5, 1.75, 3.1], fov: 34, near: 0.1, far: 50 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      aria-hidden="true"
    >
      <Cena tipo={tipo} chave={chave} arrasto={arrasto} movimento={movimento} />
    </Canvas>
  );
}
