const { myCache, newAxios } = require("../config")
const express = require("express");
const { authenticate } = require("../middleware/auth");
const { db } = require("../util/prisma");
const tracksRouter = express()

tracksRouter.use("/",authenticate)

tracksRouter.post("/worth",async(req,res)=>{
    if(!req.body.tracks || !req.body.tracks.length || req.body.tracks.length < 1 || !req.body.tracks.every(track=>typeof track == "string") || !Array.isArray(req.body.tracks)){
        res.status(400).json("Wrong tracks!")
        return
    }
    const userId = Number.parseInt(req.user.id);
    const tracks = await db.orm.public.Track
        .where((track) => track.spotifyId.in(req.body.tracks))
        .all();
    const usedTracks = await db.orm.public.UsedTracksByUser.where({ userId }).all();
    const usedTrackIds = new Set(usedTracks.map((track) => track.trackId));
    const alreadyUsed = new Set(
        tracks.filter((track) => usedTrackIds.has(track.id)).map((track) => track.spotifyId)
    );
    const to_be_added = req.body.tracks.filter((track) => !alreadyUsed.has(track));
    res.json(to_be_added)
})

tracksRouter.get("/ban/:artist",async(req,res)=>{
    if(!req.params.artist){
        res.status(400).json("Wrong artist!")
        return
    }
    const userId = Number.parseInt(req.user.id);
    const artist = await db.orm.public.Artist.where({ spotifyId: req.params.artist }).first();
    if(!artist){
        const artistData = await newAxios.get(`https://api.spotify.com/v1/artists/${req.params.artist}`,{
            headers: {
                Authorization: `Bearer ${myCache.get("spotify_access"+req.user.id)}`,
            },
        }).then(response=>{
            return {id:response.data.id,name:response.data.name}
        })
        await db.transaction(async (tx) => {
            const newArtist = await tx.orm.public.Artist.create({
                spotifyId: artistData.id,
                name: artistData.name,
            });
            await tx.orm.public.IgnoredArtistsByUser.create({ userId, artistId: newArtist.id });
        })
    }else{
        const ignoredArtists = await db.orm.public.IgnoredArtistsByUser.where({ userId }).all();
        const isAlreadyConnected = ignoredArtists.some((entry) => entry.artistId === artist.id);
        if(!isAlreadyConnected){
            await db.orm.public.IgnoredArtistsByUser.create({ userId, artistId: artist.id });
        }
    }
    myCache.del("user_"+req.user.id)
    res.json("Artist banned!")
    
})

tracksRouter.post("/usedtracks",async(req,res)=>{
    if(!req.body.tracks 
      || !req.body.tracks.length 
      || req.body.tracks.length < 1 
      || !req.body.tracks.every(track=>typeof track == "string")
      || !Array.isArray(req.body.tracks)){
        res.status(400).json("Wrong tracks!")
        return
    }
    for(const track of req.body.tracks){
      const userId = Number.parseInt(req.user.id);
      const alreadytrack = await db.orm.public.Track.where({ spotifyId: track }).first();
      if(!alreadytrack){
          const trackData = await newAxios.get(`https://api.spotify.com/v1/tracks/${track}`,{
              headers: {
                  Authorization: `Bearer ${myCache.get("spotify_access"+req.user.id)}`,
              },
          }).then(response=>{
              return {id:response.data.id,name:response.data.name,artists:[{id:response.data.artists[0].id,name:response.data.artists[0].name}]}
          })
          let alreadyArtist = await db.orm.public.Artist
              .where({ spotifyId: trackData.artists[0].id })
              .first();
          await db.transaction(async (tx) => {
            let artist = alreadyArtist;
            if (!artist) {
              artist = await tx.orm.public.Artist.create({
                spotifyId: trackData.artists[0].id,
                name: trackData.artists[0].name,
              });
            }
            const newTrack = await tx.orm.public.Track.create({
              spotifyId: trackData.id,
              name: trackData.name,
              artistId: artist.id,
            });
            await tx.orm.public.UsedTracksByUser.create({ userId, trackId: newTrack.id });
          })
      }else{
          const usedTracks = await db.orm.public.UsedTracksByUser.where({ userId }).all();
          const isAlreadyConnected = usedTracks.some((entry) => entry.trackId === alreadytrack.id);
          if(!isAlreadyConnected){
              await db.orm.public.UsedTracksByUser.create({ userId, trackId: alreadytrack.id });
          }
      }
    }
    myCache.del("user_"+req.user.id)
    res.json("Track used!")
    
})

tracksRouter.get("/unban/:artist",async(req,res)=>{
    if(!req.params.artist){
        res.status(400).json("Wrong artist!")
        return
    }
    const userId = Number.parseInt(req.user.id);
    const artist = await db.orm.public.Artist.where({ spotifyId: req.params.artist }).first();
    if(!artist){
      res.status(400).json("Wrong artist!")
      return
    }
    const ignoredArtist = await db.orm.public.IgnoredArtistsByUser
        .where({ userId, artistId: artist.id })
        .first();
    if(ignoredArtist){
      await db.orm.public.IgnoredArtistsByUser
          .where({ userId, artistId: artist.id })
          .deleteFirst();
    }
    myCache.del("user_"+req.user.id)
    res.json("Artist unbanned!")
    
})


module.exports = {tracksRouter}