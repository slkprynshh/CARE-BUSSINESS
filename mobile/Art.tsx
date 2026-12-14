import type { Piece } from "./engine";
import { ImagePlus } from "lucide-react";
export default function Art({ i }: { i: Piece }) {
  return i.photo ? (
    <img className="garment" src={i.photo} alt={i.name} />
  ) : (
    <div className="noPhoto">
      <ImagePlus size={20} /> Photo needed
    </div>
  );
}
