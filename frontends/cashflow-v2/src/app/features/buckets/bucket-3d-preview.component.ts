import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  ViewChild,
  signal,
} from '@angular/core';
import { BucketKind, CardType } from '../../state/cashflow-store.service';

@Component({
  selector: 'app-bucket-3d-preview',
  template: `
    <div class="rounded-2xl border p-4" style="border-color: var(--border); background: var(--surface-muted);">
      <div class="mb-2 flex items-center justify-between gap-2">
        <span class="badge badge-primary">
          {{ use3d() ? 'Prévia 3D (Desktop)' : 'Prévia estática acessível' }}
        </span>
        <span class="text-xs font-semibold" style="color: var(--text-muted);">
          {{ kind === 'card' ? (face === 'front' ? 'Frente do cartão' : 'Verso do cartão') : 'Moeda (sem verso)' }}
        </span>
      </div>

      @if (use3d()) {
        <div class="flex justify-center">
          <canvas
            #canvasRef
            aria-hidden="true"
            tabindex="-1"
            width="360"
            height="210"
            class="h-[210px] w-[360px] max-w-full rounded-xl"
          ></canvas>
        </div>
      } @else {
        <div
          class="mx-auto flex min-h-[160px] max-w-[20rem] flex-col justify-between rounded-xl border p-4"
          style="background: var(--surface); border-color: var(--border-strong);"
        >
          @if (kind === 'card') {
            <div class="flex items-center justify-between text-xs font-semibold" style="color: var(--text-muted);">
              <span>{{ brand || 'Cartão' }}</span>
              <span>{{ cardType || 'credito' }}</span>
            </div>
            <div class="my-3 text-lg font-bold tracking-wider tabular" style="color: var(--text-strong);">
              {{ face === 'front' ? '•••• •••• •••• ' + (last4 || '0000') : 'Validade: ' + (expiry || 'MM/AA') }}
            </div>
            <div class="text-xs" style="color: var(--text-muted);">
              {{ nickname || 'Bucket Cartão' }}
            </div>
          } @else {
            <div class="flex items-center justify-between text-xs font-semibold" style="color: var(--text-muted);">
              <span>Moeda · Dinheiro</span>
              <span>Sem verso</span>
            </div>
            <div class="my-3 text-lg font-bold" style="color: var(--text-strong);">
              {{ nickname || 'Bucket Dinheiro' }}
            </div>
            <div class="text-xs" style="color: var(--text-muted);">Visualização simplificada</div>
          }
        </div>
      }
    </div>
  `,
})
export class Bucket3dPreviewComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input() kind: BucketKind = 'card';
  @Input() face: 'front' | 'back' = 'front';
  @Input() nickname = '';
  @Input() brand = '';
  @Input() last4 = '';
  @Input() expiry = '';
  @Input() cardType: CardType | null = 'credito';

  @ViewChild('canvasRef') canvasRef?: ElementRef<HTMLCanvasElement>;

  readonly use3d = signal(this.shouldEnable3d());

  private animationFrameId: number | null = null;
  private targetRotationY = 0;
  private meshRef: { rotation: { y: number; x: number } } | null = null;
  private rendererDispose: (() => void) | null = null;

  ngAfterViewInit(): void {
    if (this.use3d()) {
      void this.initThree();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['face'] || changes['kind']) {
      this.targetRotationY = this.kind === 'card' && this.face === 'back' ? Math.PI : 0;
    }
  }

  ngOnDestroy(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
    }
    this.rendererDispose?.();
  }

  private shouldEnable3d(): boolean {
    if (typeof window === 'undefined') return false;
    const isDesktop = window.innerWidth >= 1024;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (!isDesktop || reducedMotion) return false;
    try {
      const testCanvas = document.createElement('canvas');
      return Boolean(testCanvas.getContext('webgl2') || testCanvas.getContext('webgl'));
    } catch {
      return false;
    }
  }

  private async initThree(): Promise<void> {
    const canvas = this.canvasRef?.nativeElement;
    if (!canvas) return;

    try {
      const THREE = await import('three');
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, 360 / 210, 0.1, 100);
      camera.position.set(0, 0.2, 5.2);

      const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
      renderer.setSize(360, 210, false);

      const ambient = new THREE.AmbientLight(0xfffcf7, 1.3);
      const directional = new THREE.DirectionalLight(0xd6a679, 1.8);
      directional.position.set(3, 4, 5);
      scene.add(ambient, directional);

      if (this.kind === 'card') {
        const geometry = new THREE.BoxGeometry(3.2, 1.95, 0.1);
        const frontMat = new THREE.MeshStandardMaterial({ color: 0x6f482b, roughness: 0.35, metalness: 0.2 });
        const backMat = new THREE.MeshStandardMaterial({ color: 0x1f5e53, roughness: 0.4, metalness: 0.2 });
        const edgeMat = new THREE.MeshStandardMaterial({ color: 0xd6a679, roughness: 0.3, metalness: 0.4 });
        const card = new THREE.Mesh(geometry, [edgeMat, edgeMat, edgeMat, edgeMat, frontMat, backMat]);
        scene.add(card);
        this.meshRef = card;
      } else {
        const geometry = new THREE.CylinderGeometry(1.05, 1.05, 0.16, 48);
        const coinMat = new THREE.MeshStandardMaterial({ color: 0xd6a679, roughness: 0.25, metalness: 0.65 });
        const coin = new THREE.Mesh(geometry, coinMat);
        coin.rotation.x = Math.PI / 2;
        scene.add(coin);
        this.meshRef = coin;
      }

      this.rendererDispose = () => renderer.dispose();

      const animate = () => {
        if (this.meshRef) {
          if (this.kind === 'card') {
            this.meshRef.rotation.y += (this.targetRotationY - this.meshRef.rotation.y) * 0.12;
          } else {
            this.meshRef.rotation.y += 0.012;
          }
        }
        renderer.render(scene, camera);
        this.animationFrameId = requestAnimationFrame(animate);
      };
      animate();
    } catch {
      this.use3d.set(false);
    }
  }
}
