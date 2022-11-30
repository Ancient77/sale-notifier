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

export class Skin {
    name: string
    championId: number // this cant be null on a skin (I think) //TODO replace with objectid of the champion in the database
    itemId: number
    iconURL: string
    prices: Array<{ price: number, currency: "IP" | "RP", discount: number } | null>
    releaseDate:string
    constructor(skinOffer: Offer) {
        this.name = skinOffer.localizations.en_US.name
        this.championId = parseInt(skinOffer.tags!.find(x => x.startsWith('champions'))!.split('_')[1]) //find the first tag which mentions champion and split it
        this.itemId = skinOffer.itemId
        this.iconURL = skinOffer.iconUrl //this is not a full address
        this.prices = skinOffer.prices
        this.releaseDate = skinOffer.releaseDate
    }
}
/**
 * Chromas need to be created Async since its waiting for the objectid of the main skin
 */
export class Chroma extends Skin {
    subInventoryType = "RECOLOR";
    mainSkin!: ObjectId
    private constructor(skinOffer: Offer) {
        super(skinOffer)

    }
    static async createAsync(skinOffer: Offer) {
        const me = new Chroma(skinOffer)
        me.mainSkin = await SkinCollectionDatabase.getObjectIdByItemId(skinOffer.itemRequirements!.find(x => x.inventoryType === "CHAMPION_SKIN")!.itemId)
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
        if (!this._doesUserExist(discordUserId)) {
            await this._createUser(discordUserId)
        }
        let skinObjectId = await SkinCollectionDatabase.getObjectIdByName(skinName)
        this.collection.updateOne({ "discordUserId": discordUserId }, { $push: { notifyOn:  skinObjectId  } })
    },
    async removeNotify(discordUserId: string, skinName: string) {
        if (!this._doesUserExist(discordUserId)) {
            await this._createUser(discordUserId)
        }
        let skinObjectId = await SkinCollectionDatabase.getObjectIdByName(skinName)
        this.collection.updateOne({ "discordUserId": discordUserId }, { $pull: { notifyOn:  skinObjectId  } })
    }

}

export let SkinCollectionDatabase = {
    collection: database.collection('skins'),
    async getObjectIdByName(skinName: string) {
        return (await this.collection.findOne({ "name": skinName }, { projection: { _id: 1 } }))!._id
    },
    async getObjectIdByItemId(itemID: number) {
        return (await this.collection.findOne({ "itemID": itemID }, { projection: { _id: 1 } }))!._id
    },
    getSkinByID(objectId: ObjectId) {
        return this.collection.find(objectId).explain()
    },
    async doesSkinExist(skinName: string) {
        return (await this.collection.findOne({ "name": skinName }, { projection: { _id: 0 } }) != null)     //I hope projections work if I just exclude the _id
    },
    async storeSkin(skin: Skin) {
        if (!(await this.doesSkinExist(skin.name))) {
            return this.collection.insertOne(skin)
        }
    }
}
export let ChromaCollectionDatabase = {
    collection: database.collection('chromas'),
    getObjectId(chromaName: string) {
        return this.collection.findOne({ name: chromaName }, { projection: { _id: 1 } })
    },
    getChromaByID(objectId: ObjectId) {
        return this.collection.find(objectId).explain
    },
    async doesChromaExist(chromaName: string): Promise<boolean> {
        return (await this.collection.findOne({ "name": chromaName }, { projection: { _id: 0 } }) != null)     //I hope projections work if I just exclude the _id
    },
    async storeChroma(chroma: Chroma) {
        if (!(await this.doesChromaExist(chroma.name))) {
            return this.collection.insertOne(chroma)
        }
    }
}
export let JsonStorageDatabase = {
    collection : database.collection('json-storage'),
    async storeJson(json: object) {
        let lastJson = await this.getLastByDate().explain().then(x => x.json)
        if (lastJson == json) return
        let jsonWithDate = {
            time: Date.now(),
            json: json
        }
        return this.collection.insertOne(jsonWithDate)
    },
    getLastByDate() {
        return this.collection.find({}).sort({ "time": -1 }).limit(1)
    }
}

export let ChampionDatabase = {
    collection : database.collection('champions'),
    async doesChampionExist(championName: string): Promise<boolean> {
        return (await this.collection.findOne({ "name": championName }, { projection: { _id: 0 } }) != null)     //I hope projections work if I just exclude the _id
    },
    async storeChampion(champion:Champion) {
        if (await this.doesChampionExist(champion.name)) return
        return this.collection.insertOne(champion)
    },
}