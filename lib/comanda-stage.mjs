// Presentation follows completed application events, never elapsed animation time.
export function comandaStage({reading=false,review=false,hasDraft=false,confirmed=false}={}) {
    if(reading)return 'capture';
    if(review&&hasDraft)return 'review';
    return confirmed?'booked':'capture';
}
