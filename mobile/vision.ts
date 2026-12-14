import {
  FilesetResolver,
  FaceLandmarker,
  PoseLandmarker,
  type NormalizedLandmark,
} from "@mediapipe/tasks-vision";
export async function loadModel(face: boolean) {
  const wasm = await FilesetResolver.forVisionTasks("/wasm");
  const baseOptions = {
    modelAssetPath: face
      ? "/models/face_landmarker.task"
      : "/models/pose_landmarker_lite.task",
  };
  return face
    ? FaceLandmarker.createFromOptions(wasm, { baseOptions, numFaces: 2 })
    : PoseLandmarker.createFromOptions(wasm, { baseOptions, numPoses: 2 });
}
export type Report = {
  center: number[];
  title: string;
  notes: string[];
  colors: string[];
  ratio: number;
};
export function inspect(
  model: Awaited<ReturnType<typeof loadModel>>,
  canvas: HTMLCanvasElement,
  face: boolean,
): Report | string {
  const ctx = canvas.getContext("2d")!,
    w = canvas.width,
    h = canvas.height;
  const out = model.detect(canvas);
  const sets = "faceLandmarks" in out ? out.faceLandmarks : out.landmarks;
  if (!sets.length)
    return face
      ? "Show your face in good light."
      : "Step back until your head and feet are visible.";
  if (sets.length > 1) return "Please frame just one person.";
  const p: NormalizedLandmark[] = sets[0];
  const x = (i: number) => p[i].x * w,
    y = (i: number) => p[i].y * h;
  const dist = (i: number, j: number) => Math.hypot(x(i) - x(j), y(i) - y(j));
  const required = face ? [10, 152, 234, 454, 1] : [0, 11, 12, 23, 24, 27, 28];
  if (
    required.some(
      (i) =>
        p[i].x < 0.01 ||
        p[i].x > 0.99 ||
        p[i].y < 0.01 ||
        p[i].y > 0.99 ||
        (!face && p[i].visibility < 0.55),
    )
  )
    return face
      ? "Keep your forehead and chin in frame."
      : "Show both shoulders, hips and ankles.";
  const [a, b] = face ? [234, 454] : [11, 12];
  const center = [(p[a].x + p[b].x) / 2, (p[a].y + p[b].y) / 2];
  const width = dist(a, b);
  if (width < w * (face ? 0.17 : 0.055)) return "Move a little closer.";
  if (Math.abs(y(a) - y(b)) > width * 0.17)
    return "Level your head and shoulders.";
  if (Math.abs((x(a) + x(b)) / 2 - w / 2) > w * 0.26)
    return "Move toward the center.";
  if (face && Math.abs(x(1) - (x(a) + x(b)) / 2) > width * 0.13)
    return "Look straight at the camera.";
  if (
    !face &&
    (Math.abs(p[11].z - p[12].z) * w > width * 0.65 ||
      dist(23, 24) < width * 0.3)
  )
    return "Stand square to the camera.";
  const sample = face ? [50, 280, 4] : [11, 12, 23, 24];
  let brightness = 0;
  for (const i of sample) {
    const px = ctx.getImageData(x(i) - 2, y(i) - 2, 5, 5).data;
    for (let j = 0; j < px.length; j += 4)
      brightness +=
        (px[j] * 0.3 + px[j + 1] * 0.59 + px[j + 2] * 0.11) /
        (25 * sample.length);
  }
  if (brightness < 28 || brightness > 241)
    return "Try soft daylight without backlighting.";
  if (face) {
    const ratio = dist(10, 152) / width;
    const tall = ratio > 1.39,
      wide = ratio < 1.21;
    return {
      center,
      ratio,
      title: tall
        ? "Soft horizontal lines"
        : wide
          ? "A little height"
          : "Balanced lines",
      notes: [
        tall
          ? "Try a side sweep with volume at the temples."
          : wide
            ? "Try a textured top with shorter sides."
            : "Try a relaxed side part or short textured crop.",
        tall
          ? "If you wear a beard, keep the chin short."
          : wide
            ? "A tapered beard can add vertical definition."
            : "Try even stubble or a clean shave.",
        tall
          ? "Try deeper frames with a soft rectangular shape."
          : wide
            ? "Try angular frames with a defined brow."
            : "Try rounded square frames about as wide as your temples.",
      ],
      colors:
        brightness > 150
          ? ["#213c39", "#783c34", "#e4c9a1"]
          : ["#efe5d6", "#688b91", "#29364a"],
    };
  }
  const ratio = width / dist(23, 24);
  return {
    center,
    ratio,
    title: ratio > 1.5 ? "Relaxed layers" : "Structured layers",
    notes:
      ratio > 1.5
        ? [
            "Try a soft overshirt with minimal shoulder padding.",
            "Pair with straight or relaxed trousers for balance.",
            "Try lighter trousers with a darker top.",
          ]
        : [
            "Try a structured overshirt with a defined shoulder seam.",
            "Pair with straight trousers and a mid-rise waist.",
            "Try a lighter layer over a darker base.",
          ],
    colors: ["#273548", "#839079", "#ebddc7"],
  };
}
