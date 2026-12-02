"use client";

import { startTransition, useActionState, useCallback, useEffect, useRef, useState } from "react";
import { Camera } from "iconsax-reactjs";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AuthActionError } from "@/features/auth/components/action-feedback";
import { submitLivenessAction, type KycActionState } from "@/features/kyc/actions";
import { prepareKycImage } from "@/features/kyc/image";

import { StepHeading } from "./kyc-flow";
import type { KycView } from "./types";

type CameraState = "idle" | "starting" | "live" | "captured" | "blocked" | "unavailable";

/**
 * Step 3, Figma "Biometric Liveness Verification": live camera in a 259 px circle with
 * a green ring. "Take shot" freezes the frame in the circle, turns the camera off and
 * submits that one still while the button shows "Verifying…"; success approves KYC and
 * the "Identity Approved" modal opens; a failure offers "Retake" (PRD FR-04; API-FINDINGS A9: one
 * PNG/JPG selfie ≤ 2 MB). Camera access is asked for only after the user starts;
 * if it is blocked or missing, a selfie can be uploaded instead (PRD FR-04).
 */
export function LivenessStep({ view }: { view: KycView }) {
  const [state, action, pending] = useActionState<KycActionState, FormData>(
    submitLivenessAction,
    null,
  );
  const [camera, setCamera] = useState<CameraState>("idle");
  const [shot, setShot] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [prepError, setPrepError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const backdropRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const verifying = preparing || pending;

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    for (const el of [videoRef.current, backdropRef.current]) if (el) el.srcObject = null;
  }, []);
  useEffect(() => stop, [stop]);
  // Approval (or leaving the step) must never leave the camera running behind the modal.
  useEffect(() => {
    if (view.approved) stop();
  }, [view.approved, stop]);

  const start = async () => {
    setPrepError(null);
    setShot(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamera("unavailable");
      return;
    }
    setCamera("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      for (const el of [videoRef.current, backdropRef.current]) {
        if (el) {
          el.srcObject = stream;
          await el.play().catch(() => undefined);
        }
      }
      setCamera("live");
    } catch (error) {
      setCamera(
        error instanceof DOMException && error.name === "NotAllowedError"
          ? "blocked"
          : "unavailable",
      );
    }
  };

  const send = async (blob: Blob, name: string) => {
    setPreparing(true);
    setPrepError(null);
    try {
      const selfie = await prepareKycImage(blob, name);
      const body = new FormData();
      body.set("selfie", selfie);
      startTransition(() => action(body));
    } catch (error) {
      setPrepError(error instanceof Error ? error.message : "That photo can’t be used.");
    } finally {
      setPreparing(false);
    }
  };

  const takeShot = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    // Square crop from the centre: what the user sees inside the circle.
    const side = Math.min(video.videoWidth, video.videoHeight);
    const canvas = document.createElement("canvas");
    canvas.width = side;
    canvas.height = side;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.translate(side, 0);
    ctx.scale(-1, 1); // un-mirror the preview
    ctx.drawImage(
      video,
      (video.videoWidth - side) / 2,
      (video.videoHeight - side) / 2,
      side,
      side,
      0,
      0,
      side,
      side,
    );
    // Freeze the shot in the circle and turn the camera off before uploading.
    setShot(canvas.toDataURL("image/jpeg", 0.9));
    stop();
    setCamera("captured");
    canvas.toBlob((blob) => blob && void send(blob, "selfie.jpg"), "image/jpeg", 0.9);
  };

  const upload = (file: File) => {
    stop();
    setShot(URL.createObjectURL(file));
    setCamera("captured");
    void send(file, file.name);
  };

  const outOfAttempts = view.liveness.attemptsRemaining === 0;
  const failed = camera === "captured" && !verifying && (Boolean(prepError) || state?.ok === false);

  return (
    <div className="flex flex-1 flex-col gap-8 lg:gap-[43px]">
      <StepHeading
        title="Biometric Liveness Verification"
        description="Ensure you are in good lighting. Look directly into the camera frame."
      />

      <div className="flex flex-1 flex-col gap-3">
        <div className="relative flex h-[280px] items-center justify-center overflow-hidden rounded-[20px] border border-white/15 bg-kyc-step-panel sm:h-[329px]">
          {/* Blurred copy of the camera feed (or the shot) behind the circle, as in Figma. */}
          {shot ? (
            // eslint-disable-next-line @next/next/no-img-element -- a local data/blob URL, not an asset
            <img
              src={shot}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 size-full scale-110 object-cover opacity-40 blur-xl"
            />
          ) : (
            <video
              ref={backdropRef}
              muted
              playsInline
              aria-hidden="true"
              className="absolute inset-0 size-full scale-110 -scale-x-110 object-cover opacity-40 blur-xl"
            />
          )}
          <div className="relative flex size-[220px] items-center justify-center overflow-hidden rounded-full border-[3.5px] border-liveness-ring bg-kyc-step-panel sm:size-[259px]">
            {shot ? (
              // eslint-disable-next-line @next/next/no-img-element -- a local data/blob URL, not an asset
              <img src={shot} alt="Your selfie" className="size-full object-cover" />
            ) : (
              <video
                ref={videoRef}
                muted
                playsInline
                aria-label="Camera preview"
                className="size-full -scale-x-100 object-cover"
              />
            )}
            {!shot && camera !== "live" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center text-sm text-text-muted">
                <Camera size={28} aria-hidden="true" />
                {camera === "starting" ? "Starting camera…" : "Your camera preview appears here"}
              </div>
            )}
          </div>
        </div>
        <p className="text-center text-sm font-medium text-black" aria-live="polite">
          {verifying
            ? "Verifying your selfie with the provider…"
            : "Position your face inside the oval"}
        </p>
      </div>

      {camera === "blocked" && (
        <Alert variant="warning">
          Camera access is blocked. Allow it in your browser’s site settings, or upload a selfie
          instead.
        </Alert>
      )}
      {camera === "unavailable" && (
        <Alert variant="warning">
          We couldn’t start a camera on this device. Upload a selfie instead.
        </Alert>
      )}
      {prepError && (
        <Alert variant="error" live>
          {prepError}
        </Alert>
      )}
      {!verifying && <AuthActionError state={state} />}
      {outOfAttempts && (
        <Alert variant="warning">
          You’ve used today’s liveness attempts. Please try again tomorrow.
        </Alert>
      )}

      <div className="mt-auto flex flex-col gap-3">
        {camera === "live" || (camera === "captured" && !failed) ? (
          <Button
            type="button"
            fullWidth
            loading={verifying}
            disabled={outOfAttempts || camera === "captured"}
            onClick={takeShot}
            className="h-15! rounded-lg"
          >
            {verifying ? "Verifying…" : "Take shot"}
          </Button>
        ) : (
          <Button
            type="button"
            fullWidth
            loading={camera === "starting"}
            disabled={outOfAttempts}
            onClick={() => void start()}
            className="h-15! rounded-lg"
          >
            {failed ? "Retake" : "Start camera"}
          </Button>
        )}
        <label className="cursor-pointer self-center text-sm font-medium text-text-link hover:underline has-[:focus-visible]:underline">
          Can’t use your camera? Upload a selfie
          <input
            type="file"
            accept="image/png,image/jpeg"
            capture="user"
            className="sr-only"
            disabled={verifying || outOfAttempts}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              if (file) upload(file);
              event.currentTarget.value = "";
            }}
          />
        </label>
      </div>
    </div>
  );
}
