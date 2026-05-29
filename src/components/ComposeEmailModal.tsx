import { useState } from 'react';
import { X, Send } from 'lucide-react';

interface Props {
  open: boolean;
  recipientCount: number;
  onClose: () => void;
  onSend: (subject: string, body: string) => void;
  sending?: boolean;
}

export default function ComposeEmailModal({
  open,
  recipientCount,
  onClose,
  onSend,
  sending,
}: Props) {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="glass-card w-full max-w-lg p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">Mensagem personalizada</h2>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-200">
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="mb-4 text-sm text-slate-400">
          Enviar para {recipientCount} contato(s). Use {'{{nome}}'}, {'{{email}}'}, {'{{tipoSeguro}}'}
          , etc.
        </p>
        <input
          className="input-field mb-3"
          placeholder="Assunto — ex: Olá {{nome}}, novidades da Obra Seguros"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        />
        <textarea
          className="input-field min-h-[160px]"
          placeholder="Corpo da mensagem..."
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancelar
          </button>
          <button
            type="button"
            disabled={sending || !subject.trim() || !body.trim()}
            className="btn-primary"
            onClick={() => onSend(subject, body)}
          >
            <Send className="h-4 w-4" />
            {sending ? 'Enviando...' : 'Enviar'}
          </button>
        </div>
      </div>
    </div>
  );
}
