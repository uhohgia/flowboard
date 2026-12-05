// The app used to live at "/". Forward old board bookmarks (#/board/...) and the codes that
// email sign-in links return with.
;(function () {
  var hash = window.location.hash
  var query = window.location.search
  if (/^#(\/|access_token=|error=)/.test(hash) || /[?&](code|error|error_code)=/.test(query)) {
    window.location.replace('/app/' + query + hash)
  }
})()
