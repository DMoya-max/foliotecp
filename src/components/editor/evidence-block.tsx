"use client";

import * as React from "react";
import {
  ImagePlus,
  Trash2,
  ShieldCheck,
  Pencil,
  FileImage,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  ImageEditor,
  type EditedImageResult,
} from "@/components/editor/image-editor";
import type { Evidence } from "@/types";

interface EvidenceBlockProps {
  obligationId: string;
  obligationOrder: number;
  evidences: Evidence[];
  disabled?: boolean;
  onChange: (nextEvidences: Evidence[]) => void;
}

function EvidenceThumbnail({
  evidence,
  annexCode,
  disabled,
  onEdit,
  onDelete,
}: {
  evidence: Evidence;
  annexCode: string;
  disabled?: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [url, setUrl] = React.useState<string | null>(null);

  React.useEffect(() => {
    const objectUrl = URL.createObjectURL(evidence.imageBlob);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [evidence.imageBlob]);

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
      <div className="relative aspect-[4/3] bg-slate-100">
        {url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt={evidence.label}
            className="h-full w-full object-cover"
          />
        )}
        <div className="absolute left-2 top-2 flex items-center gap-1">
          <Badge variant="default" className="text-[11px] shadow-xs">
            {annexCode}
          </Badge>
          {evidence.hasPrivacyBlur && (
            <Badge variant="sena" className="text-[10px] shadow-xs">
              <ShieldCheck className="h-3 w-3" />
              Blur 1581
            </Badge>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-3">
        <div>
          <p className="text-xs font-bold text-[#0F172A] line-clamp-1">
            {evidence.label}
          </p>
          {evidence.description && (
            <p className="mt-0.5 text-[11px] text-slate-600 line-clamp-2">
              {evidence.description}
            </p>
          )}
        </div>

        <div className="mt-3 flex items-center justify-end gap-1.5 border-t border-slate-100 pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={onEdit}
            className="h-7 px-2 text-xs"
          >
            <Pencil className="h-3 w-3" />
            Editar
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={onDelete}
            className="h-7 px-2 text-xs text-red-600 hover:bg-red-50 hover:text-red-700"
          >
            <Trash2 className="h-3 w-3" />
            Quitar
          </Button>
        </div>
      </div>
    </div>
  );
}

export function EvidenceBlock({
  obligationId,
  obligationOrder,
  evidences,
  disabled = false,
  onChange,
}: EvidenceBlockProps) {
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [draftLabel, setDraftLabel] = React.useState("");
  const [draftDescription, setDraftDescription] = React.useState("");
  const [editorOpen, setEditorOpen] = React.useState(false);
  const [editorSourceUrl, setEditorSourceUrl] = React.useState<string | null>(
    null
  );
  const [editingEvidenceId, setEditingEvidenceId] = React.useState<
    string | null
  >(null);

  React.useEffect(() => {
    return () => {
      if (editorSourceUrl) URL.revokeObjectURL(editorSourceUrl);
    };
  }, [editorSourceUrl]);

  const openEditorWithBlob = (blob: Blob, existingId: string | null) => {
    if (editorSourceUrl) URL.revokeObjectURL(editorSourceUrl);
    const url = URL.createObjectURL(blob);
    setEditorSourceUrl(url);
    setEditingEvidenceId(existingId);
    setEditorOpen(true);
  };

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!draftLabel.trim()) {
      const cleanName = file.name.replace(/\.[^.]+$/, "");
      setDraftLabel(cleanName || `Evidencia ${evidences.length + 1}`);
    }
    openEditorWithBlob(file, null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleEditorSave = (result: EditedImageResult) => {
    if (editingEvidenceId) {
      const updated = evidences.map((ev) =>
        ev.id === editingEvidenceId
          ? {
              ...ev,
              imageBlob: result.blob,
              mimeType: result.mimeType,
              width: result.width,
              height: result.height,
              hasPrivacyBlur: ev.hasPrivacyBlur || result.hasPrivacyBlur,
            }
          : ev
      );
      onChange(updated);
      setEditingEvidenceId(null);
      return;
    }

    const newEvidence: Evidence = {
      id:
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `ev-${Date.now()}`,
      obligationId,
      label:
        draftLabel.trim() ||
        `Evidencia ${obligationOrder}.${evidences.length + 1}`,
      description: draftDescription.trim(),
      imageBlob: result.blob,
      mimeType: result.mimeType,
      width: result.width,
      height: result.height,
      hasPrivacyBlur: result.hasPrivacyBlur,
      createdAt: new Date().toISOString(),
    };

    onChange([...evidences, newEvidence]);
    setDraftLabel("");
    setDraftDescription("");
  };

  const handleDelete = (id: string) => {
    onChange(evidences.filter((ev) => ev.id !== id));
  };

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileImage className="h-4 w-4 text-[#39A900]" />
          <h4 className="text-sm font-bold text-[#0F172A]">
            Evidencias / Anexos ({evidences.length})
          </h4>
        </div>
        <span className="text-xs text-slate-500">
          Numeración automática: Anexo {obligationOrder}.1, {obligationOrder}.2…
        </span>
      </div>

      {/* Formulario rápido para añadir evidencia */}
      <div className="grid gap-3 rounded-lg border border-slate-200 bg-white p-3 sm:grid-cols-12">
        <div className="sm:col-span-5">
          <Label
            htmlFor={`ev-label-${obligationId}`}
            className="text-xs text-slate-600"
          >
            Etiqueta del anexo
          </Label>
          <Input
            id={`ev-label-${obligationId}`}
            placeholder={`Ej. Acta de reunión #${evidences.length + 1}`}
            value={draftLabel}
            onChange={(e) => setDraftLabel(e.target.value)}
            disabled={disabled}
            className="mt-1 h-9 text-xs"
          />
        </div>

        <div className="sm:col-span-4">
          <Label
            htmlFor={`ev-desc-${obligationId}`}
            className="text-xs text-slate-600"
          >
            Descripción breve (opcional)
          </Label>
          <Input
            id={`ev-desc-${obligationId}`}
            placeholder="Ej. Registro fotográfico / captura"
            value={draftDescription}
            onChange={(e) => setDraftDescription(e.target.value)}
            disabled={disabled}
            className="mt-1 h-9 text-xs"
          />
        </div>

        <div className="flex items-end sm:col-span-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelected}
            className="hidden"
          />
          <Button
            type="button"
            size="sm"
            className="h-9 w-full"
            disabled={disabled}
            onClick={() => fileInputRef.current?.click()}
          >
            <ImagePlus className="h-4 w-4" />
            Adjuntar imagen
          </Button>
        </div>
      </div>

      {/* Grilla de evidencias adjuntas */}
      {evidences.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {evidences.map((ev, index) => (
            <EvidenceThumbnail
              key={ev.id}
              evidence={ev}
              annexCode={`Anexo ${obligationOrder}.${index + 1}`}
              disabled={disabled}
              onEdit={() => openEditorWithBlob(ev.imageBlob, ev.id)}
              onDelete={() => handleDelete(ev.id)}
            />
          ))}
        </div>
      ) : (
        <p className="py-2 text-center text-xs text-slate-500">
          Aún no has adjuntado evidencias para esta obligación. Al subir una
          imagen se abrirá el editor de recorte y difuminado Ley 1581.
        </p>
      )}

      <ImageEditor
        open={editorOpen}
        imageSource={editorSourceUrl}
        onOpenChange={setEditorOpen}
        onSave={handleEditorSave}
      />
    </div>
  );
}
