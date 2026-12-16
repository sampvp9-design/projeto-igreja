import { useEffect, useRef } from 'react';

/**
 * Hook para permitir clicar e arrastar (drag to scroll) em qualquer contêiner com rolagem horizontal.
 */
export function useDraggableScroll<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let isDown = false;
    let startX = 0;
    let startY = 0;
    let scrollLeft = 0;
    let hasDragged = false;

    const onMouseDown = (e: MouseEvent) => {
      // Apenas botão esquerdo do mouse
      if (e.button !== 0) return;
      isDown = true;
      hasDragged = false;
      startX = e.pageX - el.offsetLeft;
      startY = e.pageY - el.offsetTop;
      scrollLeft = el.scrollLeft;
    };

    const onMouseLeave = () => {
      if (!isDown) return;
      isDown = false;
      el.style.removeProperty('cursor');
      el.style.removeProperty('user-select');
    };

    const onMouseUp = () => {
      if (!isDown) return;
      isDown = false;
      el.style.removeProperty('cursor');
      el.style.removeProperty('user-select');

      // Pequeno atraso para impedir que o clique de seleção de aba dispare se o usuário arrastou
      setTimeout(() => {
        hasDragged = false;
      }, 50);
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isDown) return;
      const x = e.pageX - el.offsetLeft;
      const y = e.pageY - el.offsetTop;
      const walkX = x - startX;
      const walkY = y - startY;

      // Ativa o arrasto se o movimento horizontal for predominante ou maior que 4px
      if (Math.abs(walkX) > 4 && Math.abs(walkX) > Math.abs(walkY)) {
        if (!hasDragged) {
          hasDragged = true;
          el.style.cursor = 'grabbing';
          el.style.userSelect = 'none';
        }
        e.preventDefault();
        el.scrollLeft = scrollLeft - walkX * 1.25;
      }
    };

    const onClickCapture = (e: MouseEvent) => {
      if (hasDragged) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    el.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseleave', onMouseLeave);
    window.addEventListener('mouseup', onMouseUp);
    el.addEventListener('mousemove', onMouseMove);
    el.addEventListener('click', onClickCapture, true);

    return () => {
      el.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseleave', onMouseLeave);
      window.removeEventListener('mouseup', onMouseUp);
      el.removeEventListener('mousemove', onMouseMove);
      el.removeEventListener('click', onClickCapture, true);
    };
  }, []);

  return ref;
}
