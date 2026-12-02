// Other platforms keep the existing location controls.
export type MapPoint = { lat: number; lng: number };
export type MapProps = {
  point?: MapPoint;
  markerTitle: string;
  onPick?: (point: MapPoint) => void;
  focusPoint?: MapPoint;
};

export default function GoogleMap(_props: MapProps) {
  return null;
}
