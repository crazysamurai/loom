Playlists

Currently the user can only watch the videos but there is no way for them to be able to save the videos to a watchlist. Save does not mean download, we only want to keep a list of videos that user tells us to keep.

The playlists page should be accessible from the main tab bar, place the playlist icon between feed and channels.

what is on the playlists page:
1. a list of all the playlists
2. each playlist has a card in the list that includes the name of playlist, number of videos in that playlist.
3. at the top of this list of playlists is a control to create a new playlist that requires user to input a name for the playlist and ensures that it doesn't match any other playlist.
4. each playlist card is clickable which opens a page with a list of all the videos stored in that playlist

what is on each playlist's page:
1. a list of videos added to that playlist
2. each video card has a small thumbnail of the video, video name, channel name, a cross button that removes the video from that particular playlist (just like we have in channels list).
3. we're only saving the video link, rest of it we might have to fetch. see if the code in ytService.ts can be reused
4. clicking on any of the video cards opens the player page with that video
5. at the top of the page, before the scrollable list, we have the name of the playlist, number of videos it has and a button to delete the playlist.

Deleting a playlist:
1. if a user click the delete button it opens a modal
2. the modal asks for confirmation and informs that the collection of videos will be lost
3. user confirms, the delete the playlist from the list, if cancels then close the modal. 


How should it work:
1. Each thumbnail card in feed page and the video details card in player page should have a Save icon.
2. clicking this save icon opens a small modal that lists all the avaiable playlists.
3. the user selects one or more playlists and then presses save button in the modal.
4. upon clicking the save button in the modal, the video link is saved to each of the selected playlist. 
5. if the user clicks on the save icon again, it opens the same modal again but this time the playlists in which the video exists are already selected and deselecting them and then pressing save button in the modal removes the video from the deselected playlists.
