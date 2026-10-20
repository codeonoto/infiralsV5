// User-agent labels describe reported software/device families, never a fabricated hostname.
export function sessionDevice(agent='') {
 const tablet=/iPad|Tablet|Macintosh.*Mobile/i.test(agent)||(/Android/i.test(agent)&&!/Mobile/i.test(agent));
 const mobile=!tablet&&/iPhone|Android.*Mobile|Windows Phone/i.test(agent);
 const device=tablet?'tablet':mobile?'mobile':/Windows|Macintosh|Mac OS|Linux|CrOS/i.test(agent)?'desktop':'unknown';
 const name=/iPhone/i.test(agent)?'iPhone':/iPad|Macintosh.*Mobile/i.test(agent)?'iPad':/Android/i.test(agent)?tablet?'Android tablet':'Android phone':/Windows/i.test(agent)?'Windows PC':/CrOS/i.test(agent)?'Chromebook':/Macintosh|Mac OS/i.test(agent)?'Mac':/Linux/i.test(agent)?'Linux PC':'Unknown device';
 const browser=/Edg\//.test(agent)?'Edge':/Firefox\//.test(agent)?'Firefox':/Chrome\/|CriOS\//.test(agent)?'Chrome':/Safari\//.test(agent)?'Safari':'Browser unavailable';
 return {device,name,browser};
}
