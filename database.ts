import { Db, MongoClient, Collection, ObjectId } from "mongodb";

// should this be promise based?
// should maybe watch the skin collection to see new changes

let url = "mongodb://127.0.0.1:27017"
let client = new MongoClient(url, {

})
let database = client.db('sale-notifier')


interface User{
    discordUserId:string
    notifyOn:Array<ObjectId>
}
interface Skin{
    name:string
    championName:string //index by this
    championId:number
    itemId:number
    iconURL:string
    prices:Array<{price:number,currency:"IP" | "RP",discount:number} | null>
    sale:{startDate:Date,prices:Array<{price:number,currency:"IP" | "RP",discount:number} | null>}
}

export class UserCollectionDatabase{
    collection = database.collection('users')

    private createUser(discordUserId: string) {
        return this.collection.insertOne({
            "discordUserId": discordUserId,
            "notifyOn": [] //might want to point to a skin with a ID
        })
    }
    private async doesUserExist(discordUserId:string):Promise<boolean> {
            return (await this.collection.findOne({"discordUserId":discordUserId},{projection:{_id:0}})  != null)     //I hope projections work if I just exclude the _id
    }
     async addNotify(discordUserId:string,skinName:string){
        if(!this.doesUserExist(discordUserId)){
            await this.createUser(discordUserId)
        }    
        this.collection.updateOne({"discordUserId":discordUserId},{ $push: {        }})
        //TODO
    }
    async removeNotify(discordUserId:string,skinName:string){
        if(!this.doesUserExist(discordUserId)){
            await this.createUser(discordUserId)
        }
        //TODO
}

}

export class SkinCollectionDatabase{
    collection = database.collection('skins')
    getObjectId(skinName:string){
        return this.collection.findOne({name:skinName},{projection:{_id:1}})
    }
    getSkinByID(objectId:ObjectId){
        return this.collection.find(objectId) //this returns cursor?
    }
}
