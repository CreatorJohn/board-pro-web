export type Point = { x: number; y: number };

export type BoardObjectType = 'drawing' | 'text' | 'image' | 'formula';

export interface BaseBoardObject {
  id: string;
  type: BoardObjectType;
  x: number;
  y: number;
}

export interface DrawingObject extends BaseBoardObject {
  type: 'drawing';
  points: Point[];
  color: string;
  strokeWidth: number;
}

export interface TextObject extends BaseBoardObject {
  type: 'text';
  text: string;
  color: string;
  fontSize: number;
}

export interface FormulaObject extends BaseBoardObject {
  type: 'formula';
  latex: string;
  color: string;
  scale: number;
  width?: number;
  height?: number;
}

export interface ImageObject extends BaseBoardObject {
  type: 'image';
  dataUrl: string;
  width: number;
  height: number;
  scale: number;
}

export type BoardObject = DrawingObject | TextObject | FormulaObject | ImageObject;

export interface Whiteboard {
  id: string;
  title: string;
  objects: BoardObject[];
}
