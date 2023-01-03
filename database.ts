import { Db, MongoClient, Collection, ObjectId } from "mongodb";
import { Offer } from "./fetch";


let url = "mongodb://127.0.0.1:27017"
let client = new MongoClient(url, {

})
let database = client.db('sale-notifier')


export class User {
    discordUserId: string;
    notifyOn: Array<ObjectId>
    constructor(discordUserId: string, notifyOn: Array<ObjectId>) {
        this.discordUserId = discordUserId
        this.notifyOn = notifyOn
    }
}
export class Champion{
    name:string
    id:number
    prices:{cost:number,currency:"RP" | "IP",discount:number}[] | [null]
    constructor(offer:Offer){
        this.name = offer.localizations.en_US.name
        this.id = offer.itemId
        this.prices = offer.prices as unknown as Array<{ cost: number, currency: "RP" | "IP", discount: number }> | [null]
    }
}

export class Skin {
    name: string
    championId: number 
    championObjectId!:ObjectId
    itemId: number
    iconURL: string
    prices: Array<{ cost: number, currency: "RP", discount: number }> | [null] //skin can only be sold for ap and they are never null? yes can have a empty array but this is kinda false ig
    releaseDate:string
    private constructor(skinOffer: Offer) {
        this.name = skinOffer.localizations.en_US.name
        this.championId = parseInt(skinOffer.tags!.find(x => x.startsWith('champions'))!.split('_')[1]) //find the first tag which mentions champion and split it
        this.itemId = skinOffer.itemId
        this.iconURL = skinOffer.iconUrl //this is not a full address
        this.prices = skinOffer.prices as unknown as Array<{ cost: number, currency: "RP", discount: number }> | [null] //typescript being weird not letting me tell it its right so changing type to unknown first?
        this.releaseDate = skinOffer.releaseDate
    }
    static async createAsync(skinOffer: Offer) {
        const me = new Skin(skinOffer)
        me.championObjectId = await ChampionDatabase.getObjectIdByChampionId(me.championId)
        return me
    }
}
/**
 * Chromas need to be created Async since its waiting for the objectid of the main skin
 */
export class Chroma  {
    subInventoryType = "RECOLOR";
    mainSkin!: ObjectId | null
    name:string
    prices: Array<{ cost: number, currency: "RP" | "IP", discount: number }> | [null]
    releaseData:string
    private constructor(skinOffer: Offer) {
        this.name = skinOffer.localizations.en_US.name
        this.prices = skinOffer.prices
        this.releaseData = skinOffer.releaseDate
    }
    static async createAsync(skinOffer: Offer) {
        let me = new Chroma(skinOffer)
        if(skinOffer.itemRequirements!.find(x => x.inventoryType === "CHAMPION_SKIN") != undefined){
            me.mainSkin = await SkinCollectionDatabase.getObjectIdByItemId(skinOffer.itemRequirements!.find(x => x.inventoryType === "CHAMPION_SKIN")!.itemId)
        }else{
            me.mainSkin = null
        }
        
        return me
    }
}

export let UserCollectionDatabase = {
    collection : database.collection('users'),

    _createUser(discordUserId: string) {
        return this.collection.insertOne(new User(discordUserId, []))
    },
    async _doesUserExist(discordUserId: string): Promise<boolean> {
        return (await this.collection.findOne({ "discordUserId": discordUserId }, { projection: { _id: 0 } }) != null)     //I hope projections work if I just exclude the _id
    },
    async addNotify(discordUserId: string, skinName: string) {
        if (!(await this._doesUserExist(discordUserId))) {
            console.log(await this._createUser(discordUserId))
        }
        let skinObjectId = await SkinCollectionDatabase.getObjectIdByName(skinName)
        console.log(skinObjectId)
        console.log(await this.collection.updateOne({ "discordUserId": discordUserId }, { $push: { notifyOn:  skinObjectId  } }))
    },
    async removeNotify(discordUserId: string, skinName: string) {
        if (!(await this._doesUserExist(discordUserId))) {
            await this._createUser(discordUserId)
        }
        let skinObjectId = await SkinCollectionDatabase.getObjectIdByName(skinName)
        this.collection.updateOne({ "discordUserId": discordUserId }, { $pull: { notifyOn:  skinObjectId  } })
    },
    async notifyUsers(skinObjectId:ObjectId){

        this.collection.find({ notifyOn: skinObjectId }).forEach(x  => {
            
        }) //TODO discord.sendNotifyMessage(id)
    }

}

export let SkinCollectionDatabase = {
    collection: database.collection('skins'),
    async getObjectIdByName(skinName: string) {
        return (await this.collection.findOne({ "name": skinName }, { projection: { _id: 1 } }))!._id
    },
    async getObjectIdByItemId(itemID: number) {
        return (await this.collection.findOne({ "itemId": itemID }, { projection: { _id: 1 } }))!._id
    },
    getSkinByID(objectId: ObjectId):Promise<Skin> {
        return this.collection.find(objectId).next().then(x => x as unknown as Skin)
    },
    async doesSkinExist(skinName: string) {
        return (await this.collection.findOne({ "name": skinName }, { projection: { _id: 0 } }) != null)     //I hope projections work if I just exclude the _id
    },
    async storeSkin(skin: Skin) {
        if (!(await this.doesSkinExist(skin.name))) {
            return this.collection.insertOne(skin)
        }else{
            let skinObject = await this.getSkinByID(await this.getObjectIdByItemId(skin.itemId))
            if(skinObject.prices.length == 0 || skin.prices.length == 0) return
            if(skinObject.prices[0]!.cost != skin.prices[0]!.cost){
                return await this.collection.updateOne({"name":skin.name},{$set: {prices:skin.prices}})
            }
        }
    },
    getAll(){
        return this.collection.find({})
    },
    getAllForChamp(championID:number){
        return this.collection.find({championId:championID}) //might want to create index / find by objectid
    }
}
export let ChromaCollectionDatabase = {
    collection: database.collection('chromas'),
    async getObjectId(chromaName: string) {
        return (await this.collection.findOne({ name: chromaName }, { projection: { _id: 1 } }))!._id
    },
    getChromaByID(objectId: ObjectId) {
        return this.collection.find(objectId).next().then(x => x as unknown as Chroma)
    },
    async doesChromaExist(chromaName: string): Promise<boolean> {
        return (await this.collection.findOne({ "name": chromaName }, { projection: { _id: 0 } }) != null)     //I hope projections work if I just exclude the _id
    },
    async storeChroma(chroma: Chroma) {
        if (!(await this.doesChromaExist(chroma.name))) {
            return this.collection.insertOne(chroma)
        }else{
            let chromaObject = await this.getChromaByID(await this.getObjectId(chroma.name))
            if(chromaObject.prices.length == 0 || chroma.prices.length == 0) return
            if(chromaObject.prices[0]!.cost != chroma.prices[0]!.cost){
                return await this.collection.updateOne({"name":chroma.name},{$set: {prices:chroma.prices}})
            }
        }
    }
}
export let JsonStorageDatabase = {
    collection : database.collection('json-storage'),
    async storeJson(json: object) {
        let lastJson = await this.getLastByDate().next()
        
        if (lastJson &&JSON.stringify(lastJson.json) == JSON.stringify(json)) return false
        let jsonWithDate = {
            time: Date.now(),
            json: json
        }
        this.collection.insertOne(jsonWithDate)
        return true
    },
    getLastByDate() {
        return this.collection.find({}).sort({ "time": -1 }).limit(1)
    }
}

export let ChampionDatabase = {
    _collection : database.collection('champions'),
    async doesChampionExist(championName: string): Promise<boolean> {
        return (await this._collection.findOne({ "name": championName }, { projection: { _id: 0 } }) != null)     //I hope projections work if I just exclude the _id
    },
    async storeChampion(champion:Champion) {
        if (await this.doesChampionExist(champion.name)) return

        return this._collection.insertOne(champion)
    },
    async getObjectIdByName(championName: string) {
        return (await this._collection.findOne({ name: championName }, { projection: { _id: 1 } }))!._id
    },
    async getObjectIdByChampionId(championId: number) {
        return (await this._collection.findOne({ id: championId }, { projection: { _id: 1 } }))!._id
    },
    getAll(){
        return this._collection.find({})
    },
}