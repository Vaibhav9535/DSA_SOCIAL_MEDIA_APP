"""
engine/queue_ds.py
==================
FIFO Queue Data Structure implemented from first principles.

Used for:
1. Pending connection requests inbox.
2. User notifications queue (connection accepted, new post like, new comment).
"""

from typing import Any, Optional, List
import time


class QueueNode:
    """Node for a Singly Linked List backed Queue."""

    def __init__(self, data: Any):
        self.data = data
        self.next: Optional["QueueNode"] = None


class CustomQueue:
    """
    First-In First-Out (FIFO) Queue implementation.
    Offers guaranteed O(1) enqueue and O(1) dequeue operations.
    """

    def __init__(self):
        self._head: Optional[QueueNode] = None
        self._tail: Optional[QueueNode] = None
        self._size: int = 0

    def enqueue(self, item: Any) -> None:
        """Appends item to the rear of the queue in O(1) time."""
        new_node = QueueNode(item)
        if self._tail is None:
            self._head = new_node
            self._tail = new_node
        else:
            self._tail.next = new_node
            self._tail = new_node
        self._size += 1

    def dequeue(self) -> Any:
        """Removes and returns the front item of the queue in O(1) time."""
        if self.is_empty():
            raise IndexError("dequeue from empty queue")

        assert self._head is not None
        removed_data = self._head.data
        self._head = self._head.next
        if self._head is None:
            self._tail = None
        self._size -= 1
        return removed_data

    def peek(self) -> Optional[Any]:
        """Returns the item at the front without removing it. O(1)"""
        if self.is_empty():
            return None
        assert self._head is not None
        return self._head.data

    def is_empty(self) -> bool:
        """Returns True if the queue contains no elements."""
        return self._size == 0

    def __len__(self) -> int:
        return self._size

    def to_list(self) -> List[Any]:
        """Returns all elements in arrival order as a list."""
        elements = []
        curr = self._head
        while curr:
            elements.append(curr.data)
            curr = curr.next
        return elements

    def clear(self) -> None:
        """Resets the queue."""
        self._head = None
        self._tail = None
        self._size = 0


class Notification:
    """Encapsulates a user alert notification."""

    def __init__(
        self,
        notif_id: str,
        recipient: str,
        sender: str,
        notif_type: str,  # 'request', 'accepted', 'like', 'comment'
        message: str,
        timestamp: Optional[float] = None,
        is_read: bool = False
    ):
        self.notif_id = notif_id
        self.recipient = recipient
        self.sender = sender
        self.notif_type = notif_type
        self.message = message
        self.timestamp = timestamp if timestamp is not None else time.time()
        self.is_read = is_read

    def to_dict(self):
        return {
            "notif_id": self.notif_id,
            "recipient": self.recipient,
            "sender": self.sender,
            "notif_type": self.notif_type,
            "message": self.message,
            "timestamp": self.timestamp,
            "is_read": self.is_read,
        }
