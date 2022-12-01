import { Skin, Chroma, SkinCollectionDatabase, ChromaCollectionDatabase, JsonStorageDatabase, ChampionDatabase, Champion } from './database';


//some thing are null or they can be something else
export interface Offer {
    active: boolean
    bundled: null
    iconUrl: string //"https://d392eissrffsyf.cloudfront.net/storeImages/bundles/33300067.png"
    inactiveDate: null
    inventoryType: "AUGMENT" | "BOOST" | "CHAMPION_SKIN" | "CHAMPION"
    itemId: number //11500
    itemInstanceId: string//"844e16b5-9b92-4cad-9a36-5542545d2435"
    itemRequirements: null | Array<{"inventoryType":string,"itemId":number}>
    localizations: {
        en_US: {
            description: string //""
            language: string //"en_US"
            name: string //"Hexhealing"
        }
    },
    maxQuantity: number//1
    metadata: null
    offerId: string//"49717a3f-430c-4ee2-9560-5146f3e80202"
    prices: Array<{cost:number,currency:"IP" | "RP", discount:number}> | [null]//[],
    releaseDate: string//"2018-07-27T07:00:00+00:00"
    sale: null,
    subInventoryType: "RECOLOR" | null //"RECOLOR" | 
    tags: null | Array<string>
}


export async function fetchOffers() {


    let offerArray: Array<Offer> = await fetch('https://www.mingweisamuel.com/lcu-schema/lcu/catalog.json')
        .then(data => data.json())
        .then(data => data as Offer[])

    return offerArray
}

export async function populateChampion(data: Array<Offer>) {
    for (const offer of data) {
        if(offer.inventoryType === "CHAMPION"){
            await ChampionDatabase.storeChampion(new Champion(offer))
       }
    }    
}
export async function populateSkins(data: Array<Offer>) {
    for (const offer of data) {
        if(offer.inventoryType === "CHAMPION_SKIN" && offer.subInventoryType === null){
            await SkinCollectionDatabase.storeSkin(await Skin.createAsync(offer))
       }
    }
}
export async function populateChromas(data: Array<Offer>) {
    for (const offer of data) {
        if(offer.inventoryType === "CHAMPION_SKIN" && offer.subInventoryType === "RECOLOR"){
            await ChromaCollectionDatabase.storeChroma(await Chroma.createAsync(offer)) 
        }
    }
}
