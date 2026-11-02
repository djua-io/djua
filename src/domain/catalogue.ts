export type CatalogueCategory='Tous'|'Panneaux solaires'|'Batteries'|'Onduleurs'|'Accessoires'
export type CatalogueProduct={name:string;brand:string;category:Exclude<CatalogueCategory,'Tous'>;power:string;detail:string;price:string;image:string;active:boolean;used:boolean}
