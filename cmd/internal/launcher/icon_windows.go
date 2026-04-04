package launcher

import "encoding/base64"

const trayIconBase64 = "AAABAAEAEBAAAAAAIAC9AAAAFgAAAIlQTkcNChoKAAAADUlIRFIAAAAQAAAAEAgGAAAAH/P/YQAAAAFzUkdCAK7OHOkAAAAEZ0FNQQAAsY8L/GEFAAAACXBIWXMAAA7DAAAOwwHHb6hkAAAAUklEQVQ4T6XKMQoAMRQC0dz/0skWsXAQ2U+EaR6ub/uxiJMiTnLQ6CUHjV5y0OglB41ectDoJQeNXnLQ6CUHjV5yaOP35tDG7y3ipIiTIv5s7QMiyFi29vkN3gAAAABJRU5ErkJggg=="

var trayIconData = mustDecodeTrayIcon()

func trayIcon() []byte {
	return trayIconData
}

func mustDecodeTrayIcon() []byte {
	data, err := base64.StdEncoding.DecodeString(trayIconBase64)
	if err != nil {
		panic(err)
	}

	return data
}
