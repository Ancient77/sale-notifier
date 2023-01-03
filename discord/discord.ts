import { Client, GatewayIntentBits, Collection, AutocompleteInteraction } from 'discord.js';
import { EventEmitter, once } from 'events'
import { commands } from './slashCommand';


export class DiscordController extends EventEmitter {
  idName: string | undefined
  channel: string | undefined
  client: Client
  discordReady: boolean = false
  lastEmbedUpdate: Date = new Date()
  
  //commands: Collection<any,any>; //!!
  constructor( token: string, name?: string,channel?: string) {
    super()
    this.idName = name
    this.channel = channel
    //this.commands = new Collection()
    this.client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildEmojisAndStickers] })
    this.client.login(token)
    this.client.on('ready', () => {
      this.discordReady = true
      console.log(`Bot Logged in as ${this.client?.user?.tag}!`)
    })
    this.client.on('error',(err) =>{console.error(err)})
    this.client.on('interactionCreate', async interaction => {
      //if (interaction.channelId !== channel) return
      if (interaction.isChatInputCommand()) {
        await commands.execute(interaction)
      } 
      if(interaction.isAutocomplete()){
        await commands.autocomplete(interaction)
      }
    })
    

  
}
}