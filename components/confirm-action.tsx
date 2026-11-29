'use client';
import Sheet from './sheet';
export default function ConfirmAction({title,message,onConfirm,onCancel}:{title:string;message:string;onConfirm:()=>void;onCancel:()=>void}){
 return <Sheet swipeDismiss title={title} onClose={onCancel}><p className="confirm-action-message">{message}</p><div className="confirm-action-buttons"><button type="button" className="button secondary" onClick={onCancel}>Voltar</button><button type="button" className="button primary" onClick={onConfirm}>Confirmar</button></div></Sheet>;
}
