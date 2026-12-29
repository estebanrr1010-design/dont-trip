export interface ProjectedLabelHandle {
  update: (
    itemId: number,
    screenX: number,
    screenY: number,
    zDepth: number,
    visible: boolean,
    mode: 'idle' | 'hovered' | 'dragging' | 'dropzone' | 'unpack',
    label: string,
  ) => void;
}
