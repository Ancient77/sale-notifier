import { Client, GatewayIntentBits,Collection } from "discord.js"
import { EventEmitter, once } from 'events'


export class DiscordController extends EventEmitter {
  idName: string
  channel: string
  client: Client
  discordReady: boolean = false
  lastEmbedUpdate: Date = new Date()
  embedUpdateLock: Lock = new Lock()
  commands: Collection<any,any>; //!!
  constructor(name: string, token: string, channel: string) {
    super()
    this.idName = name
    this.channel = channel
    this.commands = new Collection()
    this.client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildEmojisAndStickers] })
    this.client.login(token)
    this.client.on('ready', () => {
      this.discordReady = true
      console.log(`Bot Logged in as ${this.client?.user?.tag}!`)
    })
    this.client.on('error',(err) =>{console.error(err)})
    this.client.on('interactionCreate', async interaction => {
      if (interaction.channelId !== channel) return
      if (interaction.isButton()) {
        
      } else if (interaction.isChatInputCommand()) {
        
      } else if (interaction.isModalSubmit()) {
        
      }else if (interaction.isCommand()){

      }
    })

  
}
}