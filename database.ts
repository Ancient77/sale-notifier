import { Db, MongoClient, Collection } from "mongodb";



export class MongoConnection {
    client: MongoClient
    url: string
    database: Db
    users: UserCollection
    constructor(dbName: string) {
        this.url = "mongodb://127.0.0.1:27017"
        this.client = new MongoClient(this.url, {

        })
        this.database = this.client.db(dbName)
        //this.client.connect()
        this.users = new UserCollection(this.database, 'users')
    }
}

class UserCollection {
    database: Db
    collection: Collection
    constructor(database: Db, collectionName: string) {
        this.database = database
        this.collection = this.database.collection(collectionName)
    }
    private createUser(discordUserId: string) {
        this.collection.insertOne({
            "discordUserId": discordUserId,
            "notifyOn": [] //might want to point to a skin with a ID
        })
    }

}

