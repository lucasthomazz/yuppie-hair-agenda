type PreviousBooking={date:string;time:string;staff_id:string;price_cents:number;duration:number;lifecycle:string;version:number};
type EditedBooking={date:string;time:string;staffId:string;priceCents:number;duration:number;resetStarted?:unknown};
export function editedLifecycle(previous:PreviousBooking,draft:EditedBooking):{lifecycle:string;confirmationRequired:boolean};
export function bookingAuditNote(previous:PreviousBooking,draft:EditedBooking,lifecycle:string):string;
