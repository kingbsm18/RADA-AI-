# tracker.py
import numpy as np

class SimpleTracker:
    def __init__(self, max_lost=10, iou_threshold=0.3):
        self.next_id = 0
        self.tracks = []
        self.max_lost = max_lost
        self.iou_threshold = iou_threshold

    def update(self, detections):
        if not self.tracks:
            for det in detections:
                self.tracks.append({'id': self.next_id, 'bbox': det, 'lost': 0})
                self.next_id += 1
            return [t['id'] for t in self.tracks]

        iou_matrix = np.zeros((len(self.tracks), len(detections)))
        for t, track in enumerate(self.tracks):
            for d, det in enumerate(detections):
                iou_matrix[t, d] = self._iou(track['bbox'], det)

        used_det = set()
        assignments = [-1] * len(self.tracks)
        indices = np.unravel_index(np.argsort(-iou_matrix, axis=None), iou_matrix.shape)
        for t, d in zip(indices[0], indices[1]):
            if assignments[t] == -1 and d not in used_det and iou_matrix[t, d] > self.iou_threshold:
                assignments[t] = d
                used_det.add(d)

        updated_ids = []
        for t_idx, det_idx in enumerate(assignments):
            track = self.tracks[t_idx]
            if det_idx >= 0:
                track['bbox'] = detections[det_idx]
                track['lost'] = 0
                updated_ids.append(track['id'])
            else:
                track['lost'] += 1

        for d_idx, det in enumerate(detections):
            if d_idx not in used_det:
                new_track = {'id': self.next_id, 'bbox': det, 'lost': 0}
                self.tracks.append(new_track)
                self.next_id += 1
                updated_ids.append(new_track['id'])

        self.tracks = [t for t in self.tracks if t['lost'] <= self.max_lost]
        return [t['id'] for t in self.tracks]

    def _iou(self, boxA, boxB):
        xA = max(boxA[0], boxB[0]); yA = max(boxA[1], boxB[1])
        xB = min(boxA[2], boxB[2]); yB = min(boxA[3], boxB[3])
        interArea = max(0, xB - xA) * max(0, yB - yA)
        boxAArea = (boxA[2]-boxA[0]) * (boxA[3]-boxA[1])
        boxBArea = (boxB[2]-boxB[0]) * (boxB[3]-boxB[1])
        return interArea / float(boxAArea + boxBArea - interArea + 1e-6)