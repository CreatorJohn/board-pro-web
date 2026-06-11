import React, { useRef, useEffect, useState, useMemo } from 'react';
import { useWhiteboardStore } from '../store/useWhiteboardStore';
import { useDialogStore } from '../store/useDialogStore';
import type { Point, BoardObject, ImageObject, FormulaObject } from '../types/whiteboard';
import { v4 as uuidv4 } from 'uuid';
import { renderLaTeXToDataURL } from '../utils/latex';
import { splitImageIntoBlobs } from '../utils/image-processing';

const measureText = (text: string, fontSize: number): { width: number } => {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return { width: text.length * fontSize * 0.5 };
  ctx.font = `${fontSize}px sans-serif`;
  return ctx.measureText(text);
};

export const Canvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const eraserBuffersRef = useRef<Map<string, HTMLCanvasElement>>(new Map());
  const { showDialog } = useDialogStore();
  const { 
    whiteboard, 
    activeTool, 
    color, 
    strokeWidth, 
    addObject, 
    addObjects,
    removeObject, 
    removeObjects,
    updateObjects,
    updateObject,
    replaceObjects,
    selectedObjectIds,
    selectObject,
    setSelectedObjectIds,
    pushUndo,
    addRecentFormula
  } = useWhiteboardStore();
  
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPoints, setCurrentPoints] = useState<Point[]>([]);
  const [textInput, setTextInput] = useState<{ x: number, y: number, value: string } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSelecting, setIsSelecting] = useState(false);
  const [isScaling, setIsScaling] = useState(false);
  const [dragStart, setDragStart] = useState<Point | null>(null);
  const [selectionBox, setSelectionBox] = useState<{ start: Point, end: Point } | null>(null);
  const [formulaImages, setFormulaImages] = useState<Record<string, HTMLImageElement>>({});
  const [activeErasures, setActiveErasures] = useState<Set<string>>(new Set());
  const [mousePos, setMousePos] = useState<Point | null>(null);
  const [lastPos, setLastPos] = useState<Point | null>(null);
  const [hasPushedUndoForStroke, setHasPushedUndoForStroke] = useState(false);

  // Load formula images and regular images
  useEffect(() => {
    whiteboard.objects.forEach(async (obj) => {
      if ((obj.type === 'formula' || obj.type === 'image') && !formulaImages[obj.id]) {
        let url = '';
        let width = 0;
        let height = 0;

        if (obj.type === 'formula') {
          const res = await renderLaTeXToDataURL(obj.latex, obj.color);
          url = res.url;
          width = res.width;
          height = res.height;
        } else if (obj.type === 'image') {
          url = (obj as ImageObject).dataUrl;
          width = (obj as ImageObject).width;
          height = (obj as ImageObject).height;
        }

        const img = new Image();
        img.src = url;
        img.onload = () => {
          setFormulaImages(prev => ({ ...prev, [obj.id]: img }));
          if (obj.type === 'formula' && (obj as FormulaObject).width === undefined) {
             updateObject(obj.id, { width, height }, false);
          }
        };
      }
    });
  }, [whiteboard.objects, formulaImages, updateObject]);

  // Compute bounding box for selection
  const selectionBounds = useMemo(() => {
    if (selectedObjectIds.length === 0) return null;
    const selectedObjs = whiteboard.objects.filter(obj => selectedObjectIds.includes(obj.id));
    if (selectedObjs.length === 0) return null;

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

    selectedObjs.forEach(obj => {
      if (obj.type === 'drawing') {
        obj.points.forEach(p => {
          minX = Math.min(minX, p.x);
          minY = Math.min(minY, p.y);
          maxX = Math.max(maxX, p.x);
          maxY = Math.max(maxY, p.y);
        });
      } else if (obj.type === 'text') {
        const metrics = measureText(obj.text, obj.fontSize);
        minX = Math.min(minX, obj.x);
        minY = Math.min(minY, obj.y - obj.fontSize);
        maxX = Math.max(maxX, obj.x + metrics.width);
        maxY = Math.max(maxY, obj.y);
      } else if (obj.type === 'formula' || obj.type === 'image') {
        const o = obj as FormulaObject | ImageObject;
        const w = (o.width || 0) * o.scale;
        const h = (o.height || 0) * o.scale;
        minX = Math.min(minX, o.x);
        minY = Math.min(minY, o.y);
        maxX = Math.max(maxX, o.x + w);
        maxY = Math.max(maxY, o.y + h);
      }
    });

    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
  }, [whiteboard.objects, selectedObjectIds]);

  // Redraw the canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    whiteboard.objects.forEach((obj) => {
      ctx.save();
      ctx.setLineDash([]);
      const isSelected = selectedObjectIds.includes(obj.id);
      if (isSelected) {
        ctx.shadowBlur = 10;
        ctx.shadowColor = 'rgba(59, 130, 246, 0.5)';
      }

      if (obj.type === 'drawing') {
        ctx.strokeStyle = obj.color;
        ctx.lineWidth = obj.strokeWidth;
        ctx.beginPath();
        if (obj.points.length > 0) {
          ctx.moveTo(obj.points[0].x, obj.points[0].y);
          for (let i = 1; i < obj.points.length; i++) {
            ctx.lineTo(obj.points[i].x, obj.points[i].y);
          }
        }
        ctx.stroke();
      } else if (obj.type === 'text') {
        ctx.fillStyle = obj.color;
        ctx.font = `${obj.fontSize}px sans-serif`;
        ctx.fillText(obj.text, obj.x, obj.y);
      } else if (obj.type === 'formula' || obj.type === 'image') {
        const o = obj as FormulaObject | ImageObject;
        if (!activeErasures.has(o.id)) {
          const img = formulaImages[o.id];
          if (img) {
            ctx.drawImage(img, o.x, o.y, (o.width || 0) * o.scale, (o.height || 0) * o.scale);
          }
        } else {
          const buffer = eraserBuffersRef.current.get(o.id);
          if (buffer) {
            ctx.drawImage(buffer, o.x, o.y, (o.width || 0) * o.scale, (o.height || 0) * o.scale);
          }
        }
      }
      ctx.restore();
    });

    if (selectionBounds && activeTool === 'select') {
      ctx.save();
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(selectionBounds.x - 4, selectionBounds.y - 4, selectionBounds.w + 8, selectionBounds.h + 8);
      ctx.setLineDash([]);
      ctx.fillStyle = 'white';
      ctx.strokeRect(selectionBounds.x + selectionBounds.w + 2, selectionBounds.y + selectionBounds.h + 2, 14, 14);
      ctx.fillRect(selectionBounds.x + selectionBounds.w + 2, selectionBounds.y + selectionBounds.h + 2, 14, 14);
      ctx.restore();
    }

    if (isDrawing && currentPoints.length > 1) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = strokeWidth;
      ctx.beginPath();
      ctx.moveTo(currentPoints[0].x, currentPoints[0].y);
      for (let i = 1; i < currentPoints.length; i++) {
        ctx.lineTo(currentPoints[i].x, currentPoints[i].y);
      }
      ctx.stroke();
      ctx.restore();
    }

    if (isSelecting && selectionBox) {
      ctx.save();
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      ctx.fillStyle = 'rgba(59, 130, 246, 0.1)';
      const x = Math.min(selectionBox.start.x, selectionBox.end.x);
      const y = Math.min(selectionBox.start.y, selectionBox.end.y);
      const w = Math.abs(selectionBox.start.x - selectionBox.end.x);
      const h = Math.abs(selectionBox.start.y - selectionBox.end.y);
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
      ctx.restore();
    }

    if (activeTool === 'eraser' && mousePos) {
      ctx.save();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(mousePos.x, mousePos.y, strokeWidth, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fill();
      ctx.restore();
    }
  }, [whiteboard, isDrawing, currentPoints, color, strokeWidth, selectedObjectIds, isSelecting, selectionBox, selectionBounds, activeTool, formulaImages, activeErasures, mousePos]);

  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      if (!canvas || !canvas.parentElement) return;
      canvas.width = canvas.parentElement.clientWidth;
      canvas.height = canvas.parentElement.clientHeight;
    };
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedObjectIds.length > 0) {
        if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
        removeObjects(selectedObjectIds);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedObjectIds, removeObjects]);

  const getPointerPos = (e: React.PointerEvent): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const getHitObject = (pos: Point): BoardObject | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    for (let i = whiteboard.objects.length - 1; i >= 0; i--) {
      const obj = whiteboard.objects[i];
      if (obj.type === 'drawing') {
        const threshold = Math.max(obj.strokeWidth, 10);
        for (const p of obj.points) {
          if (Math.sqrt((pos.x - p.x)**2 + (pos.y - p.y)**2) <= threshold) return obj;
        }
      } else if (obj.type === 'text') {
        ctx.font = `${obj.fontSize}px sans-serif`;
        const metrics = ctx.measureText(obj.text);
        if (pos.x >= obj.x && pos.x <= obj.x + metrics.width && 
            pos.y >= obj.y - obj.fontSize && pos.y <= obj.y) return obj;
      } else if (obj.type === 'formula' || obj.type === 'image') {
        const o = obj as FormulaObject | ImageObject;
        const w = (o.width || 0) * o.scale;
        const h = (o.height || 0) * o.scale;
        if (pos.x >= o.x && pos.x <= o.x + w && 
            pos.y >= o.y && pos.y <= o.y + h) return obj;
      }
    }
    return null;
  };

  const isPointInRect = (pos: Point, rect: { x: number, y: number, w: number, h: number }) => {
    return pos.x >= rect.x && pos.x <= rect.x + rect.w &&
           pos.y >= rect.y && pos.y <= rect.y + rect.h;
  };

  const startPartialErase = (id: string) => {
    if (!hasPushedUndoForStroke) {
      pushUndo();
      setHasPushedUndoForStroke(true);
    }
    const obj = whiteboard.objects.find(o => o.id === id) as FormulaObject | ImageObject;
    if (!obj) return;
    const img = formulaImages[id];
    if (!img) return;

    const buffer = document.createElement('canvas');
    buffer.width = img.width;
    buffer.height = img.height;
    const bctx = buffer.getContext('2d')!;
    bctx.drawImage(img, 0, 0);
    eraserBuffersRef.current.set(id, buffer);
    setActiveErasures(prev => new Set(prev).add(id));
  };

  const handleStart = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const pos = getPointerPos(e);
    setMousePos(pos);
    setLastPos(pos);
    setHasPushedUndoForStroke(false);

    if (activeTool === 'pen') {
      setIsDrawing(true);
      setCurrentPoints([pos]);
    } else if (activeTool === 'eraser') {
      const hit = getHitObject(pos);
      if (hit && (hit.type === 'formula' || hit.type === 'image')) {
        startPartialErase(hit.id);
      } else if (hit) {
        pushUndo();
        setHasPushedUndoForStroke(true);
        removeObject(hit.id, false);
      }
    } else if (activeTool === 'text') {
      if (textInput) handleTextSubmit();
      else setTextInput({ x: pos.x, y: pos.y, value: '' });
    } else if (activeTool === 'formula') {
      showDialog({
        title: 'Insert Formula',
        message: 'Enter LaTeX formula',
        type: 'formula',
        onConfirm: async (val) => {
          if (val?.trim()) {
            addRecentFormula(val);
            const { url, width, height } = await renderLaTeXToDataURL(val, color);
            const img = new Image();
            img.src = url;
            img.onload = () => {
              const buffer = document.createElement('canvas');
              buffer.width = width;
              buffer.height = height;
              const bctx = buffer.getContext('2d')!;
              bctx.drawImage(img, 0, 0);
              const blobs = splitImageIntoBlobs(buffer);
              const newObjects: ImageObject[] = blobs.map(blob => ({
                id: uuidv4(),
                type: 'image',
                x: pos.x + blob.offsetX * 0.25,
                y: pos.y + blob.offsetY * 0.25,
                width: blob.width,
                height: blob.height,
                scale: 0.25,
                dataUrl: blob.dataUrl
              }));

              const promises = newObjects.map(obj => {
                return new Promise<void>((resolve) => {
                  const blobImg = new Image();
                  blobImg.src = obj.dataUrl;
                  blobImg.onload = () => {
                    setFormulaImages(prev => ({ ...prev, [obj.id]: blobImg }));
                    resolve();
                  };
                });
              });

              Promise.all(promises).then(() => {
                addObjects(newObjects);
              });
            }
          }
        }
      });
    } else if (activeTool === 'select') {
      if (selectionBounds) {
        const hx = selectionBounds.x + selectionBounds.w + 2;
        const hy = selectionBounds.y + selectionBounds.h + 2;
        if (pos.x >= hx && pos.x <= hx + 14 && pos.y >= hy && pos.y <= hy + 14) {
          setIsScaling(true);
          setDragStart(pos);
          pushUndo();
          return;
        }

        if (isPointInRect(pos, selectionBounds)) {
          setIsDragging(true);
          setDragStart(pos);
          pushUndo();
          return;
        }
      }

      const hit = getHitObject(pos);
      if (hit) {
        if (!selectedObjectIds.includes(hit.id)) selectObject(hit.id, e.shiftKey);
        setIsDragging(true);
        setDragStart(pos);
        pushUndo();
      } else {
        setIsSelecting(true);
        setSelectionBox({ start: pos, end: pos });
        if (!e.shiftKey) selectObject(null);
      }
    }
  };

  const handleMove = (e: React.PointerEvent) => {
    const pos = getPointerPos(e);
    setMousePos(pos);

    if (isDrawing) {
      setCurrentPoints((prev) => [...prev, pos]);
    } else if (isDragging && dragStart) {
      const dx = pos.x - dragStart.x;
      const dy = pos.y - dragStart.y;
      updateObjects(selectedObjectIds, (obj) => {
        if (obj.type === 'drawing') return { points: obj.points.map(p => ({ x: p.x + dx, y: p.y + dy })) };
        return { x: obj.x + dx, y: obj.y + dy };
      }, false);
      setDragStart(pos);
    } else if (isScaling && dragStart && selectionBounds) {
      const dx = pos.x - dragStart.x;
      const dy = pos.y - dragStart.y;
      const scaleX = (selectionBounds.w + dx) / selectionBounds.w;
      const scaleY = (selectionBounds.h + dy) / selectionBounds.h;
      const scale = (scaleX + scaleY) / 2;
      
      if (selectionBounds.w > 5 && selectionBounds.h > 5) {
        updateObjects(selectedObjectIds, (obj) => {
          if (obj.type === 'drawing') {
            return { points: obj.points.map(p => ({ 
              x: selectionBounds.x + (p.x - selectionBounds.x) * scale, 
              y: selectionBounds.y + (p.y - selectionBounds.y) * scale 
            })) };
          } else if (obj.type === 'text') {
            return { 
              x: selectionBounds.x + (obj.x - selectionBounds.x) * scale, 
              y: selectionBounds.y + (obj.y - selectionBounds.y) * scale,
              fontSize: Math.max(5, Math.round(obj.fontSize * scale))
            };
          } else if (obj.type === 'formula' || obj.type === 'image') {
            const o = obj as FormulaObject | ImageObject;
            return {
              x: selectionBounds.x + (o.x - selectionBounds.x) * scale,
              y: selectionBounds.y + (o.y - selectionBounds.y) * scale,
              scale: Math.max(0.1, o.scale * scale)
            }
          }
          return {};
        }, false);
      }
      setDragStart(pos);
    } else if (activeTool === 'eraser' && e.buttons === 1) {
      activeErasures.forEach(id => {
        const obj = whiteboard.objects.find(o => o.id === id) as FormulaObject | ImageObject;
        const buffer = eraserBuffersRef.current.get(id);
        if (obj && buffer && lastPos) {
          const bctx = buffer.getContext('2d')!;
          bctx.save();
          bctx.globalCompositeOperation = 'destination-out';
          bctx.lineCap = 'round';
          bctx.lineJoin = 'round';
          bctx.lineWidth = (strokeWidth * 2) / obj.scale;
          bctx.beginPath();
          bctx.moveTo((lastPos.x - obj.x) / obj.scale, (lastPos.y - obj.y) / obj.scale);
          bctx.lineTo((pos.x - obj.x) / obj.scale, (pos.y - obj.y) / obj.scale);
          bctx.stroke();
          bctx.restore();
        }
      });

      const hit = getHitObject(pos);
      if (hit) {
        if (hit.type === 'drawing' || hit.type === 'text') {
           if (!hasPushedUndoForStroke) {
             pushUndo();
             setHasPushedUndoForStroke(true);
           }
           removeObject(hit.id, false);
        } else if ((hit.type === 'formula' || hit.type === 'image') && !activeErasures.has(hit.id)) {
           startPartialErase(hit.id);
        }
      }
    } else if (isSelecting && selectionBox) {
      setSelectionBox({ ...selectionBox, end: pos });
    }
    setLastPos(pos);
  };

  const handleEnd = () => {
    if (isDrawing && currentPoints.length > 1) {
      addObject({ id: uuidv4(), type: 'drawing', x: 0, y: 0, points: [...currentPoints], color, strokeWidth });
    } else if (activeErasures.size > 0) {
      const replacementsMap = new Map<string, BoardObject[]>();
      const allNewCacheEntries: Record<string, HTMLImageElement> = {};
      const promises: Promise<void>[] = [];

      activeErasures.forEach(id => {
        const obj = whiteboard.objects.find(o => o.id === id) as FormulaObject | ImageObject;
        const buffer = eraserBuffersRef.current.get(id);
        if (obj && buffer) {
          const blobs = splitImageIntoBlobs(buffer);
          if (blobs.length === 0) {
            replacementsMap.set(obj.id, []);
          } else {
            const newObjects: ImageObject[] = blobs.map(blob => ({
              id: uuidv4(),
              type: 'image',
              x: obj.x + blob.offsetX * obj.scale,
              y: obj.y + blob.offsetY * obj.scale,
              width: blob.width,
              height: blob.height,
              scale: obj.scale,
              dataUrl: blob.dataUrl
            }));
            replacementsMap.set(obj.id, newObjects);

            newObjects.forEach(newObj => {
              promises.push(new Promise<void>((resolve) => {
                const img = new Image();
                img.src = newObj.dataUrl;
                img.onload = () => {
                  allNewCacheEntries[newObj.id] = img;
                  resolve();
                };
              }));
            });
          }
        }
      });

      Promise.all(promises).then(() => {
        setFormulaImages(prev => ({ ...prev, ...allNewCacheEntries }));
        replaceObjects(replacementsMap, false);
        setActiveErasures(new Set());
        eraserBuffersRef.current.clear();
      });
    } else if (isSelecting && selectionBox) {
      const x1 = Math.min(selectionBox.start.x, selectionBox.end.x);
      const y1 = Math.min(selectionBox.start.y, selectionBox.end.y);
      const x2 = Math.max(selectionBox.start.x, selectionBox.end.x);
      const y2 = Math.max(selectionBox.start.y, selectionBox.end.y);
      const hitIds = whiteboard.objects.filter(obj => {
        if (obj.type === 'drawing') return obj.points.some(p => p.x >= x1 && p.x <= x2 && p.y >= y1 && p.y <= y2);
        if (obj.type === 'text') {
          const metrics = measureText(obj.text, obj.fontSize);
          return !(obj.x + metrics.width < x1 || obj.x > x2 || obj.y < y1 || obj.y - obj.fontSize > y2);
        }
        if (obj.type === 'formula' || obj.type === 'image') {
          const o = obj as FormulaObject | ImageObject;
          const w = (o.width || 0) * o.scale;
          const h = (o.height || 0) * o.scale;
          return !(o.x + w < x1 || o.x > x2 || o.y + h < y1 || o.y > y2);
        }
        return false;
      }).map(obj => obj.id);
      setSelectedObjectIds(hitIds);
    }
    setIsDrawing(false);
    setCurrentPoints([]);
    setIsDragging(false);
    setIsSelecting(false);
    setIsScaling(false);
    setDragStart(null);
    setSelectionBox(null);
    setLastPos(null);
    setHasPushedUndoForStroke(false);
  };

  const handleTextSubmit = () => {
    if (textInput && textInput.value.trim()) {
      addObject({ id: uuidv4(), type: 'text', x: textInput.x, y: textInput.y, text: textInput.value, color, fontSize: 24 });
    }
    setTextInput(null);
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    const pos = getPointerPos(e as unknown as React.PointerEvent);
    const hit = getHitObject(pos);
    
    if (hit && hit.type === 'formula') {
      showDialog({
        title: 'Edit Formula',
        message: 'Modify LaTeX formula',
        type: 'formula',
        defaultValue: hit.latex,
        onConfirm: (val) => {
          if (val?.trim()) {
            updateObject(hit.id, { 
              latex: val,
            });
            setFormulaImages(prev => {
              const next = { ...prev };
              delete next[hit.id];
              return next;
            });
          }
        }
      });
    }
  };

  return (
    <div className="w-full h-full relative overflow-hidden bg-white">
      <canvas
        ref={canvasRef}
        onPointerDown={handleStart}
        onPointerMove={handleMove}
        onPointerUp={handleEnd}
        onPointerLeave={() => { setMousePos(null); handleEnd(); }}
        onPointerCancel={handleEnd}
        onDoubleClick={handleDoubleClick}
        onPointerEnter={(e) => setMousePos(getPointerPos(e))}
        className="block touch-none"
        style={{ cursor: activeTool === 'eraser' ? 'none' : 'default' }}
      />
      {textInput && (
        <div className="absolute z-30" style={{ left: textInput.x, top: textInput.y - 24 }}>
          <input
            autoFocus
            className="bg-transparent border-none outline-none font-sans text-[24px]"
            style={{ color }}
            value={textInput.value}
            onChange={(e) => setTextInput({ ...textInput, value: e.target.value })}
            onBlur={handleTextSubmit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleTextSubmit();
              if (e.key === 'Escape') setTextInput(null);
            }}
          />
        </div>
      )}
    </div>
  );
};
